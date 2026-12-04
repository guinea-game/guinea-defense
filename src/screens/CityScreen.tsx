// Guinea City hub: 4 buildings, each opening an in-place bottom-sheet panel (same visual
// language as BattleScreen's UpgradePanel) — except the Farm card, which just jumps to the
// Farm page (one swipe further left) instead of opening a panel.
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spendableGold } from "../game/engine/world";
import { doResearch, researchCost } from "../game/engine/lab";
import { RESEARCH } from "../game/config/research";
import { startExpedition, claimExpedition, expeditionReady, expeditionRemaining } from "../game/engine/expedition";
import { EXPEDITIONS, GUINEA_VARIANTS } from "../game/config/expeditions";
import { cookAndSell, canCook } from "../game/engine/kitchen";
import { RECIPES } from "../game/config/recipes";
import { INGREDIENTS } from "../game/config/ingredients";
import type { DishKind, ExpeditionTargetKind, ResearchKind, World } from "../game/types";
import { backgroundLayers } from "../assets/manifest";
import { playSfx } from "../runtime/sound";
import { formatGold } from "../ui/HUD";
import { GameButton } from "../ui/GameButton";
import { NineSlice } from "../ui/NineSlice";
import { Card, CostButton } from "../ui/PanelCard";
import { Portrait } from "../ui/Portrait";
import { StrokedText } from "../ui/StrokedText";
import { EdgeArrow } from "../ui/EdgeArrow";
import { cityPortraits, icons, kit } from "../ui/kit";
import { colors, fonts, shadow, shadowSm } from "../ui/theme";

type BuildingId = "lab" | "expedition" | "restaurant" | "farm";

const BUILDINGS: { id: BuildingId; name: string; portrait: number }[] = [
  { id: "lab", name: "연구소", portrait: cityPortraits.witch },
  { id: "expedition", name: "원정대", portrait: cityPortraits.cowboy },
  { id: "restaurant", name: "식당", portrait: cityPortraits.chef },
  { id: "farm", name: "농장", portrait: cityPortraits.plain },
];

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function LabPanel({ world, bump }: { world: World; bump: () => void }) {
  const gold = spendableGold(world);
  const kinds = Object.keys(RESEARCH) as ResearchKind[];
  return (
    <ScrollView contentContainerStyle={styles.listCol}>
      {kinds.map((k) => {
        const def = RESEARCH[k];
        const level = world.save.research[k];
        return (
          <Card key={k} style={styles.row}>
            <Portrait source={cityPortraits.witch} frames={4} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {def.name} <Text style={styles.titleLv}>Lv.{level}/{def.maxLevel}</Text>
              </Text>
              <Text style={styles.desc}>{def.desc}</Text>
            </View>
            <CostButton
              cost={researchCost(world.save.research, k)}
              gold={gold}
              label="연구"
              onPress={() => {
                if (doResearch(world, k)) {
                  playSfx("levelup", 0.6);
                  bump();
                }
              }}
            />
          </Card>
        );
      })}
    </ScrollView>
  );
}

function ExpeditionPanel({ world, bump }: { world: World; bump: () => void }) {
  const active = world.save.expedition.active;
  const discovered = world.save.expedition.discovered;
  return (
    <ScrollView contentContainerStyle={styles.listCol}>
      {active ? (
        <Card style={styles.col}>
          <Text style={styles.title}>{EXPEDITIONS[active.target].name}으로 떠난 원정대</Text>
          <Text style={styles.desc}>{expeditionReady(world) ? "도착했어요! 보상을 받아보세요." : `남은 시간 ${fmtTime(expeditionRemaining(world))}`}</Text>
          <GameButton
            variant={expeditionReady(world) ? "green" : "gray"}
            disabled={!expeditionReady(world)}
            onPress={() => {
              if (claimExpedition(world)) {
                playSfx("clear", 0.6);
                bump();
              }
            }}
          >
            완료
          </GameButton>
        </Card>
      ) : (
        (Object.keys(EXPEDITIONS) as ExpeditionTargetKind[]).map((k) => {
          const def = EXPEDITIONS[k];
          return (
            <Card key={k} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{def.name}</Text>
                <Text style={styles.desc}>소요 시간 {fmtTime(def.durationSec)} · 신규 기니 발견 확률 {Math.round(def.discoverChance * 100)}%</Text>
              </View>
              <GameButton
                variant="green"
                onPress={() => {
                  if (startExpedition(world, k)) {
                    playSfx("click", 0.5);
                    bump();
                  }
                }}
              >
                파견
              </GameButton>
            </Card>
          );
        })
      )}
      <Card style={styles.col}>
        <Text style={styles.title}>
          발견한 기니 <Text style={styles.titleLv}>{discovered.length}/{GUINEA_VARIANTS.length}</Text>
        </Text>
        <View style={styles.discoveredRow}>
          {GUINEA_VARIANTS.map((v) =>
            discovered.includes(v) ? (
              <Portrait key={v} source={cityPortraits[v]} frames={4} size={40} />
            ) : (
              <View key={v} style={styles.lockedSlot}>
                <Text style={styles.lockedText}>?</Text>
              </View>
            ),
          )}
        </View>
      </Card>
    </ScrollView>
  );
}

function RestaurantPanel({ world, bump }: { world: World; bump: () => void }) {
  const kinds = Object.keys(RECIPES) as DishKind[];
  return (
    <ScrollView contentContainerStyle={styles.listCol}>
      {kinds.map((k) => {
        const def = RECIPES[k];
        const ok = canCook(world.save.ingredients, k);
        const needs = Object.entries(def.needs)
          .map(([ing, qty]) => `${INGREDIENTS[ing as keyof typeof INGREDIENTS].name} ${world.save.ingredients[ing as keyof typeof world.save.ingredients]}/${qty}`)
          .join(" · ");
        return (
          <Card key={k} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{def.name}</Text>
              <Text style={styles.desc}>{needs}</Text>
            </View>
            <GameButton
              variant={ok ? "green" : "gray"}
              disabled={!ok}
              silent
              onPress={() => {
                if (cookAndSell(world, k)) {
                  playSfx("start", 0.6);
                  bump();
                }
              }}
            >
              {`조리 +${def.sellPrice}G`}
            </GameButton>
          </Card>
        );
      })}
    </ScrollView>
  );
}

export function CityScreen({ world, active, onGoBattle, onGoFarm }: { world: World; active: boolean; onGoBattle: () => void; onGoFarm: () => void }) {
  const [open, setOpen] = useState<BuildingId | null>(null);
  const [, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);
  const insets = useSafeAreaInsets();

  // Keep expedition countdowns / etc. visibly ticking while this panel is open.
  useEffect(() => {
    if (!active) return;
    const id = setInterval(bump, 1000);
    return () => clearInterval(id);
  }, [active]);

  return (
    <View style={styles.root}>
      <Image source={backgroundLayers.panorama} resizeMode="cover" style={StyleSheet.absoluteFill} />
      <View style={styles.tint} />
      <View style={[styles.topBar, { paddingTop: 10 + insets.top, paddingLeft: 14 + insets.left, paddingRight: 14 + insets.right }]}>
        <View style={styles.goldPill}>
          <Image source={icons.gold} style={styles.goldIcon} />
          <Text style={styles.goldText}>{formatGold(spendableGold(world))}</Text>
        </View>
        <StrokedText style={styles.cityTitle} strokeColor="#2a4d1e" strokeWidth={2}>
          기니도시
        </StrokedText>
      </View>

      <View style={[styles.grid, { paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right, paddingBottom: 20 + insets.bottom }]}>
        {BUILDINGS.map((b) => (
          <Pressable
            key={b.id}
            style={styles.buildingCard}
            onPress={() => {
              playSfx("click", 0.4);
              if (b.id === "farm") onGoFarm();
              else setOpen(b.id);
            }}
          >
            <NineSlice slice={kit.tabGreen} scale={0.32} />
            <Portrait source={b.portrait} frames={4} size={56} />
            <Text style={styles.buildingName}>{b.name}</Text>
          </Pressable>
        ))}
      </View>
      <EdgeArrow side="right" label="전투" onPress={onGoBattle} />
      <EdgeArrow side="left" label="농장" onPress={onGoFarm} />

      {open && (
        <View style={[styles.sheet, { paddingLeft: 12 + insets.left, paddingRight: 12 + insets.right, paddingBottom: 8 + insets.bottom }]}>
          <NineSlice slice={kit.panelLarge} scale={0.4} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{BUILDINGS.find((b) => b.id === open)!.name}</Text>
            <Pressable onPress={() => setOpen(null)} style={styles.closeBtn}>
              <NineSlice slice={kit.buttonCream} scale={0.32} />
              <Text style={styles.tabText}>▼</Text>
            </Pressable>
          </View>
          {open === "lab" && <LabPanel world={world} bump={bump} />}
          {open === "expedition" && <ExpeditionPanel world={world} bump={bump} />}
          {open === "restaurant" && <RestaurantPanel world={world} bump={bump} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#2fa3f7" },
  tint: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(20,30,15,0.18)" },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingTop: 10 },
  goldPill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(40,30,15,0.55)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14 },
  goldIcon: { width: 18, height: 18 },
  goldText: { fontFamily: fonts.bold, color: "#ffe27a", fontSize: 14 },
  cityTitle: { fontFamily: fonts.bold, fontSize: 20, color: "#eafcd0" },
  grid: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 16, padding: 20 },
  buildingCard: { width: 128, height: 128, alignItems: "center", justifyContent: "center", gap: 2, ...shadow },
  buildingName: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream, marginTop: 2 },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, height: "55%", paddingHorizontal: 12, paddingTop: 8, paddingBottom: 8, ...shadow },
  sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  closeBtn: { paddingHorizontal: 12, height: 30, alignItems: "center", justifyContent: "center", paddingBottom: 3, ...shadowSm },
  tabText: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  listCol: { gap: 8, paddingBottom: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  col: { gap: 4 },
  title: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  titleLv: { fontFamily: fonts.bold, fontSize: 13, color: colors.brown },
  desc: { fontFamily: fonts.light, fontSize: 12, color: colors.brown, letterSpacing: -0.36 },
  discoveredRow: { flexDirection: "row", gap: 6, marginTop: 4, flexWrap: "wrap" },
  lockedSlot: { width: 40, height: 40, borderRadius: 8, backgroundColor: "rgba(0,0,0,0.18)", alignItems: "center", justifyContent: "center" },
  lockedText: { fontFamily: fonts.bold, fontSize: 16, color: colors.muted },
});
