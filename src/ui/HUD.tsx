import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { isBossWave } from "../game/config/waves";
import type { WavePhase } from "../game/types";
import { ProgressBar } from "./ProgressBar";
import { StrokedText } from "./StrokedText";
import { SettingsButton } from "./Settings";
import { NineSlice } from "./NineSlice";
import { icons, kit } from "./kit";
import { colors, fonts, shadow, shadowSm } from "./theme";

export type HudState = {
  gold: number;
  wave: number;
  phase: WavePhase;
  phaseTime: number;
  wallHp: number;
  wallMax: number;
  gateHp: number;
  gateMax: number;
  bestWave: number;
  speed: number;
  paused: boolean;
  remaining: number;
  infiniteGold: boolean;
};

export function formatGold(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(1)}K`;
  return `${Math.floor(n)}`;
}

export function HUD({ hud, onSpeed, onPause, onHome, onSettings }: { hud: HudState; onSpeed: () => void; onPause: () => void; onHome: () => void; onSettings: () => void }) {
  const boss = isBossWave(hud.wave);
  return (
    <View style={styles.row} pointerEvents="box-none">
      <Pressable onPress={onHome} style={styles.wavePlate}>
        <NineSlice slice={kit.panelBrown} scale={0.35} />
        <StrokedText style={[styles.waveText, boss && { color: "#ffd0c4" }]} strokeColor={colors.line} strokeWidth={1.5}>
          {boss ? `보스 웨이브 ${hud.wave}` : `웨이브 ${hud.wave}`}
        </StrokedText>
        <Text style={styles.sub}>최고 {hud.bestWave} · 남은 적 {hud.remaining}</Text>
      </Pressable>

      <View style={styles.bars}>
        <View style={styles.barRow}>
          <Image source={icons.shield} style={styles.barIcon} />
          <ProgressBar style={{ flex: 1 }} height={18} fill="green" progress={(hud.wallHp / Math.max(1, hud.wallMax)) * 100} label={`성벽 ${Math.ceil(hud.wallHp)}/${hud.wallMax}`} />
        </View>
        {hud.gateMax > 0 && (
          <View style={styles.barRow}>
            <Image source={icons.swords} style={styles.barIconSm} />
            <ProgressBar style={{ flex: 1 }} height={13} fill="blue" progress={(hud.gateHp / hud.gateMax) * 100} label={`성문 ${Math.ceil(hud.gateHp)}`} />
          </View>
        )}
      </View>

      <View style={styles.goldPlate}>
        <NineSlice slice={kit.panel} scale={0.3} />
        <Image source={icons.gold} style={styles.goldIcon} />
        <StrokedText style={styles.goldText} strokeColor={colors.line} strokeWidth={1.2}>
          {hud.infiniteGold ? "∞" : formatGold(hud.gold)}
        </StrokedText>
      </View>

      <Pressable onPress={onSpeed} style={styles.smallBtn}>
        <NineSlice slice={hud.speed > 1 ? kit.buttonGreen : kit.buttonCream} scale={0.35} />
        <Text style={[styles.smallBtnText, hud.speed > 1 && { color: colors.cream }]}>{hud.speed}x</Text>
      </Pressable>
      <Pressable onPress={onPause} style={styles.smallBtn}>
        <NineSlice slice={kit.buttonCream} scale={0.35} />
        <Text style={styles.smallBtnText}>{hud.paused ? "▶" : "II"}</Text>
      </Pressable>
      <SettingsButton onPress={onSettings} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, paddingTop: 6 },
  wavePlate: { paddingHorizontal: 14, paddingTop: 4, paddingBottom: 7, minWidth: 128, alignItems: "center", ...shadow },
  waveText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  sub: { fontFamily: fonts.bold, fontSize: 10, color: "#fde6be", marginTop: 1 },
  bars: { flex: 1, maxWidth: 360, gap: 3 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  barIcon: { width: 24, height: 24, resizeMode: "contain" },
  barIconSm: { width: 20, height: 20, resizeMode: "contain", marginHorizontal: 2 },
  goldPlate: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 6, gap: 4, minWidth: 96, marginLeft: "auto", ...shadow },
  goldIcon: { width: 22, height: 22, resizeMode: "contain" },
  goldText: { fontFamily: fonts.bold, fontSize: 16, color: "#ffd75e" },
  smallBtn: { width: 42, height: 36, alignItems: "center", justifyContent: "center", paddingBottom: 3, ...shadowSm },
  smallBtnText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
});
