// Battle screen: wires the pure engine (src/game) to the Skia renderer (src/render)
// and the RN UI (src/ui). Holds no game rules itself.
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import type { SkTypeface } from "@shopify/react-native-skia";
import { grantGold, toggleInfiniteGold, togglePause, toggleSpeed } from "../game/engine/world";
import * as economy from "../game/engine/economy";
import { advanceWave } from "../game/engine/step";
import { isAlive } from "../game/engine/combat";
import { MONSTERS } from "../game/config/monsters";
import { saveGame } from "../game/save";
import type { GameEvent, World } from "../game/types";
import { loadImageBank, loadTypeface, type ImageBank } from "../render/images";
import { fonts as fontFiles } from "../assets/manifest";
import { BattleCanvas } from "../runtime/BattleCanvas";
import { playBgm, playSfx } from "../runtime/sound";
import { HUD, type HudState } from "../ui/HUD";
import { UpgradePanel, type PanelTab } from "../ui/UpgradePanel";
import { Banner, type BannerData } from "../ui/Banner";
import { NineSlice } from "../ui/NineSlice";
import { kit } from "../ui/kit";
import { colors, fonts, shadow } from "../ui/theme";
import { useViewportSize } from "../ui/ViewportFrame";
import { EdgeArrow } from "../ui/EdgeArrow";
import { SettingsModal } from "../ui/Settings";
import { DigButton, HireButton, MinePad, MineViewToggle, type MineView } from "../ui/Mine";
import { cameraTarget, mineScroll } from "../game/camera";
import { MINE_PITCH, MINE_REAL } from "../game/config/mine";
import { digMine, hireMiner } from "../game/engine/mine";

const PANEL_HEIGHT_RATIO = 0.38;
const BOTTOM_BAR_H = 52;
const PANEL_MIN_H = 176;

function snapshot(w: World): HudState {
  return {
    gold: w.save.gold,
    wave: w.wave,
    phase: w.phase,
    phaseTime: w.phaseTime,
    wallHp: w.wallHp,
    wallMax: w.layout.maxHp,
    gateHp: w.gateHp,
    gateMax: w.layout.gateMaxHp,
    bestWave: w.save.bestWave,
    speed: w.speed,
    paused: w.paused,
    remaining: w.spawnQueue.length + w.monsters.filter(isAlive).length,
    infiniteGold: w.devInfiniteGold,
  };
}

/** `world` is owned by WorldPager and shared with CityScreen/FarmScreen (same gold/ingredient pool). */
export default function BattleScreen({ world, onGoCity }: { world: World; onGoCity: () => void }) {
  const { width, height } = useViewportSize();
  const insets = useSafeAreaInsets();
  // Keep UI out of the notch / rounded corners / home indicator; the canvas stays full-bleed.
  const padL = insets.left;
  const padR = insets.right;
  const [ready, setReady] = useState<{ bank: ImageBank; typeface: SkTypeface | null } | null>(null);
  const [progress, setProgress] = useState(0);
  const [hud, setHud] = useState<HudState | null>(snapshot(world));
  const [panelOpen, setPanelOpen] = useState(false);
  const [underground, setUnderground] = useState(false);
  const [mineView, setMineView] = useState<MineView>("big");
  const [minePan, setMinePan] = useState({ x: 0, y: 0 });
  const [tab, setTab] = useState<PanelTab>("units");
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [banner, setBanner] = useState<BannerData | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const pausedBySettings = useRef(false);
  const [, setVersion] = useState(0);
  const lastHud = useRef(0);
  const lastSave = useRef(0);
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── load (just the Skia art bank + typeface — `world` itself is already ready) ──
  useEffect(() => {
    let alive = true;
    Promise.all([loadImageBank((d, t) => alive && setProgress(d / t)), loadTypeface(fontFiles.bold)]).then(([bank, typeface]) => {
      if (!alive) return;
      setReady({ bank, typeface });
    });
    return () => {
      alive = false;
    };
  }, []);

  const showBanner = useCallback((b: Omit<BannerData, "id">, ms = 1800) => {
    if (bannerTimer.current) clearTimeout(bannerTimer.current);
    setBanner({ ...b, id: Date.now() });
    bannerTimer.current = setTimeout(() => setBanner(null), ms);
  }, []);

  const handleEvents = useCallback(
    (w: World, events: GameEvent[]) => {
      for (const e of events) {
        switch (e.type) {
          case "waveStart":
            if (!e.boss) showBanner({ title: `웨이브 ${e.wave}`, tone: "wave" }, 1300);
            playBgm(e.boss ? "boss" : "field");
            break;
          case "bossAppear":
            showBanner({ title: `${MONSTERS[e.kind].name} 출현!`, sub: "보스를 쓰러뜨리면 체크포인트가 저장돼요", tone: "boss" }, 2400);
            playSfx("boss", 0.8);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
            break;
          case "waveCleared":
            showBanner({ title: "웨이브 클리어!", sub: `+${e.reward}G`, tone: "clear" }, 1600);
            playSfx("clear", 0.6);
            break;
          case "bossDefeated":
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            break;
          case "defeated":
            showBanner({ title: "성벽이 무너졌다…", sub: `웨이브 ${e.checkpoint}부터 다시 도전! 방어를 강화해 보세요`, tone: "defeat" }, 2800);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
            break;
          case "hit":
            playSfx(e.crit ? "crit" : "hit", e.crit ? 0.5 : 0.25);
            break;
          case "explode":
            playSfx("crit", 0.35);
            break;
          case "wallHit":
            playSfx("toggle", 0.2);
            break;
        }
      }
      const now = Date.now();
      if (now - lastHud.current > 120) {
        lastHud.current = now;
        setHud(snapshot(w));
      }
      if (w.dirty && now - lastSave.current > 4000) {
        lastSave.current = now;
        w.dirty = false;
        saveGame(w.save);
      }
    },
    [showBanner],
  );

  const act = useCallback(
    (fn: (w: World) => boolean, sound?: "levelup" | "toggle") => {
      if (fn(world)) {
        if (sound) playSfx(sound, 0.6);
        Haptics.selectionAsync().catch(() => {});
        setHud(snapshot(world));
        setVersion((v) => v + 1);
      }
    },
    [world],
  );

  // The battle holds still while settings are open; a pause the player set themselves stays.
  const openSettings = () => {
    pausedBySettings.current = !world.paused;
    if (!world.paused) togglePause(world);
    setHud(snapshot(world));
    setSettingsOpen(true);
  };
  const closeSettings = () => {
    if (pausedBySettings.current && world.paused) togglePause(world);
    setHud(snapshot(world));
    setSettingsOpen(false);
  };

  const onNextWave = useCallback(() => {
    if (advanceWave(world)) {
      playSfx("click", 0.5);
      Haptics.selectionAsync().catch(() => {});
      setHud(snapshot(world));
    }
  }, [world]);

  const onTapWorld = useCallback(
    (x: number, y: number) => {
      const w = world;
      let best: { id: string; d: number } | null = null;
      for (const s of w.layout.slots) {
        const d = Math.hypot(s.x - x, s.y + 30 - y);
        if (d < 42 && (!best || d < best.d)) best = { id: s.id, d };
      }
      if (!best) return;
      if (moving) {
        if (economy.swapSlots(w, moving, best.id)) playSfx("toggle", 0.5);
        setMoving(null);
        setSelectedSlot(best.id);
        setVersion((v) => v + 1);
        return;
      }
      playSfx("click", 0.4);
      setSelectedSlot(best.id);
      setTab("units");
      setPanelOpen(true);
      setUnderground(false);
    },
    [world, moving],
  );

  if (!ready || !hud) {
    return (
      <View style={[styles.root, styles.loading]}>
        <ActivityIndicator color={colors.cream} />
        <Text style={styles.loadingText}>성벽을 세우는 중… {Math.round(progress * 100)}%</Text>
      </View>
    );
  }

  // At least PANEL_MIN_H so the cards fit on short landscape phones (~360-400pt tall).
  const panelH = (panelOpen ? Math.max(PANEL_MIN_H, Math.round(height * PANEL_HEIGHT_RATIO)) : BOTTOM_BAR_H) + insets.bottom;
  const sceneH = height - panelH + 18; // panel art overlaps the dirt a little
  const frame = { width, height: sceneH, topInset: 58, groundBand: Math.max(36, sceneH * 0.14), leftInset: padL, floorDepth: height - sceneH, underground };
  const w = world;
  const real = underground && mineView === "real";
  const scroll = mineScroll(w.layout, frame);
  const clampPan = (x: number, y: number) => ({ x: Math.min(scroll.maxX, Math.max(0, x)), y: Math.min(scroll.maxY, Math.max(0, y)) });
  const pan = clampPan(minePan.x, minePan.y);
  const viewport = { ...frame, realSize: real ? { panX: pan.x, panY: pan.y } : undefined };
  // in the whole-mine view the dig button sits on the floor it opens
  const wholeCam = underground && !real ? cameraTarget(w.layout, viewport) : null;
  const nextFloorY = wholeCam ? wholeCam.floorY + (MINE_REAL.top + w.save.mine.depth * MINE_PITCH + MINE_REAL.roomH / 2) * wholeCam.zoom : 0;

  const dig = () => {
    const dug = digMine(w);
    if (dug) {
      playSfx("levelup", 0.6);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      setHud(snapshot(w));
      setVersion((v) => v + 1);
      saveGame(w.save);
    }
    return dug;
  };

  return (
    <View style={styles.root}>
      <View style={{ height: sceneH }}>
        <BattleCanvas
          world={w}
          bank={ready.bank}
          typeface={ready.typeface}
          viewport={viewport}
          drawOptions={{ showSlots: panelOpen && tab === "units", selectedSlot }}
          onFrame={handleEvents}
          onTapWorld={onTapWorld}
        />
        <View style={[styles.hud, { paddingLeft: padL, paddingRight: padR }]} pointerEvents="box-none">
          <HUD
            hud={hud}
            onSpeed={() => {
              toggleSpeed(w);
              setHud(snapshot(w));
            }}
            onPause={() => {
              togglePause(w);
              setHud(snapshot(w));
            }}
            onSettings={openSettings}
            onHome={() => {
              saveGame(w.save);
              router.back();
            }}
          />
          {__DEV__ && (
            <View style={[styles.devRow, { right: 10 + padR }]}>
              <Text style={styles.devTag}>DEV</Text>
              <Pressable
                style={styles.devBtn}
                onPress={() => {
                  grantGold(w, 100_000);
                  setHud(snapshot(w));
                  setVersion((v) => v + 1);
                }}
              >
                <Text style={styles.devBtnText}>+100K</Text>
              </Pressable>
              <Pressable
                style={[styles.devBtn, hud.infiniteGold && styles.devBtnOn]}
                onPress={() => {
                  toggleInfiniteGold(w);
                  setHud(snapshot(w));
                  setVersion((v) => v + 1);
                }}
              >
                <Text style={styles.devBtnText}>무한 {hud.infiniteGold ? "ON" : "OFF"}</Text>
              </Pressable>
            </View>
          )}
          {hud.phase === "prep" && (
            <View style={styles.prepTag} pointerEvents="none">
              <Text style={styles.prepText}>다음 웨이브까지 {Math.max(0, Math.ceil(4 - hud.phaseTime))}초 · 지금 강화하세요!</Text>
            </View>
          )}
          {hud.phase === "cleared" && (
            <View style={styles.nextWaveRow} pointerEvents="box-none">
              <Pressable style={styles.nextWaveBtn} onPress={onNextWave}>
                <NineSlice slice={kit.buttonGreen} scale={0.4} />
                <Text style={styles.nextWaveText}>다음 웨이브 ▶</Text>
              </Pressable>
            </View>
          )}
        </View>
        {wholeCam && <DigButton world={w} onDig={dig} style={{ top: nextFloorY - 17 }} />}
        {real && (
          <>
            <DigButton
              world={w}
              style={{ bottom: 6 }}
              onDig={() => {
                // bring the next floor into view
                if (dig()) setMinePan(clampPan(pan.x, (w.save.mine.depth - 1) * MINE_PITCH));
              }}
            />
            <MinePad pan={pan} max={{ x: scroll.maxX, y: scroll.maxY }} stepX={scroll.stepX} onPan={(x, y) => setMinePan(clampPan(x, y))} right={padR + 12} bottom={4} />
          </>
        )}
        {underground && (
          <HireButton
            world={w}
            top={84}
            left={padL + 12}
            onHire={() => {
              if (hireMiner(w)) {
                playSfx("levelup", 0.5);
                Haptics.selectionAsync().catch(() => {});
                setHud(snapshot(w));
                setVersion((v) => v + 1);
                saveGame(w.save);
              }
            }}
          />
        )}
        {underground && <MineViewToggle view={mineView} onChange={setMineView} top={84} right={padR + 12} />}
        {banner && <Banner banner={banner} />}
        {hud.paused && (
          <View style={styles.pauseVeil} pointerEvents="none">
            <Text style={styles.pauseText}>일시정지</Text>
          </View>
        )}
      </View>

      <View style={[styles.bottom, { height: panelH, paddingLeft: padL, paddingRight: padR, paddingBottom: insets.bottom }]}>
        {panelOpen ? (
          <UpgradePanel
            world={w}
            tab={tab}
            onTab={(t) => {
              setTab(t);
              setMoving(null);
            }}
            selectedSlot={selectedSlot}
            onSelectSlot={setSelectedSlot}
            moving={moving}
            onMove={setMoving}
            act={act}
            onClose={() => {
              setPanelOpen(false);
              setSelectedSlot(null);
              setMoving(null);
            }}
          />
        ) : (
          <View style={styles.bar}>
            {(
              [
                ["units", "유닛 소환"],
                ["floors", "성벽 강화"],
                ["facilities", "방어시설"],
              ] as const
            ).map(([id, label]) => (
              <Pressable
                key={id}
                style={styles.barBtn}
                onPress={() => {
                  playSfx("click", 0.4);
                  setTab(id);
                  setPanelOpen(true);
                  setUnderground(false);
                }}
              >
                <NineSlice slice={kit.buttonCream} scale={0.32} />
                <Text style={styles.barText}>{label}</Text>
              </Pressable>
            ))}
            <Pressable
              style={styles.barBtn}
              onPress={() => {
                playSfx("click", 0.4);
                setUnderground((v) => !v);
              }}
            >
              <NineSlice slice={underground ? kit.buttonGreen : kit.buttonCream} scale={0.32} />
              <Text style={[styles.barText, underground && { color: colors.cream }]}>{underground ? "지상으로" : "지하광산"}</Text>
            </Pressable>
          </View>
        )}
      </View>
      {/* level with the bottom bar's buttons; rides on top of the panel while one is open */}
      <EdgeArrow side="left" label="기니도시" onPress={onGoCity} bottom={panelOpen ? panelH : insets.bottom + 6} />
      {settingsOpen && <SettingsModal onClose={closeSettings} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.appBackground },
  loading: { alignItems: "center", justifyContent: "center", gap: 10 },
  loadingText: { fontFamily: fonts.bold, color: colors.cream, fontSize: 14 },
  hud: { ...StyleSheet.absoluteFill },
  devRow: { position: "absolute", right: 10, top: 48, flexDirection: "row", alignItems: "center", gap: 4 },
  devTag: { fontFamily: fonts.bold, fontSize: 10, color: "#fff", backgroundColor: "#c8553d", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4, overflow: "hidden" },
  devBtn: { backgroundColor: "rgba(40,30,25,0.75)", borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.4)" },
  devBtnOn: { backgroundColor: "#3d7a2c", borderColor: "#c9f08a" },
  devBtnText: { fontFamily: fonts.bold, fontSize: 11, color: "#fff" },
  prepTag: { alignSelf: "center", marginTop: 6, backgroundColor: "rgba(61,81,58,0.8)", paddingHorizontal: 14, paddingVertical: 4, borderRadius: 12 },
  prepText: { fontFamily: fonts.bold, color: colors.cream, fontSize: 12 },
  nextWaveRow: { alignItems: "center", marginTop: 8 },
  nextWaveBtn: { minWidth: 180, minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 20, paddingTop: 5, paddingBottom: 9, ...shadow },
  nextWaveText: { fontFamily: fonts.bold, color: colors.cream, fontSize: 16 },
  pauseVeil: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.25)", alignItems: "center", justifyContent: "center" },
  pauseText: { fontFamily: fonts.bold, color: "#fff", fontSize: 28 },
  bottom: { marginTop: -18 },
  bar: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 12, paddingTop: 4 },
  barBtn: { paddingHorizontal: 18, height: 36, alignItems: "center", justifyContent: "center", paddingBottom: 3 },
  barText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
});
