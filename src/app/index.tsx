import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { loadGame, resetGame, saveGame } from "../game/save";
import type { SaveData } from "../game/types";
import { GameButton } from "../ui/GameButton";
import { StrokedText } from "../ui/StrokedText";
import { Portrait } from "../ui/Portrait";
import { icons, portraits } from "../ui/kit";
import { fonts, shadowSm } from "../ui/theme";
import { playBgm } from "../runtime/sound";
import { titleBackground } from "../assets/manifest";
import { useViewportSize } from "../ui/ViewportFrame";
import { SettingsButton, SettingsModal } from "../ui/Settings";

export default function TitleScreen() {
  const [save, setSave] = useState<SaveData | null>(null);
  const { width, height } = useViewportSize();
  const insets = useSafeAreaInsets();
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Gentle idle bob for the crown — a small bit of motion keeps the title screen from feeling static.
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = withDelay(400, withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 900, easing: Easing.inOut(Easing.sin) })), -1, false));
  }, [bob]);
  const crownStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -bob.value * 5 }, { rotate: `${(bob.value - 0.5) * 6}deg` }],
  }));

  useEffect(() => {
    loadGame().then(setSave);
    playBgm("title");
  }, []);

  return (
    <View style={styles.root}>
      <Image source={titleBackground} resizeMode="stretch" style={[styles.background, { width, height }]} />
      <View style={styles.center}>
        <View style={styles.logoRow}>
          <Animated.Image source={icons.crown} style={[styles.crown, crownStyle]} />
        </View>
        <StrokedText style={styles.logo} strokeColor="#6b3d12" strokeWidth={3}>
          기니 디펜스
        </StrokedText>
        <Text style={styles.subLogo}>Guinea Defense</Text>
        <View style={styles.squad}>
          {(["mage", "archer", "knight", "cannoneer"] as const).map((k) => (
            <View key={k} style={styles.squadSlot}>
              <View style={styles.squadShadow} />
              <Portrait source={portraits[k]} frames={4} size={78} />
            </View>
          ))}
        </View>
        <View style={styles.buttons}>
          <GameButton variant="green" style={styles.start} textStyle={styles.startText} onPress={() => router.push("/battle")}>
            {save && save.bestWave > 0 ? `이어하기 (웨이브 ${save.checkpointWave})` : "게임 시작"}
          </GameButton>
          {save && save.bestWave > 0 ? (
            <GameButton
              variant="cream"
              style={styles.reset}
              onPress={async () => {
                const fresh = await resetGame();
                await saveGame(fresh);
                setSave(fresh);
              }}
            >
              처음부터
            </GameButton>
          ) : null}
        </View>
        {save && save.bestWave > 0 ? (
          <Text style={styles.meta}>
            최고 웨이브 {save.bestWave} · {save.wall.floors}층
          </Text>
        ) : null}
      </View>
      <SettingsButton onPress={() => setSettingsOpen(true)} style={[styles.settings, { top: 12 + insets.top, right: 12 + insets.right }]} />
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#2fa3f7" },
  background: { position: "absolute", top: 0, left: 0 },
  settings: { position: "absolute" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  logoRow: { flexDirection: "row", marginBottom: -12 },
  crown: { width: 56, height: 44, resizeMode: "contain" },
  logo: { fontFamily: fonts.bold, fontSize: 54, color: "#ffd34e", textShadowColor: "rgba(60,30,0,0.35)", textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 6 },
  subLogo: { fontFamily: fonts.bold, fontSize: 16, color: "#6b3d12", backgroundColor: "#fbe7c0", paddingHorizontal: 14, paddingVertical: 2, borderRadius: 10, marginTop: 2, ...shadowSm },
  squad: { flexDirection: "row", gap: 4, marginTop: 6 },
  squadSlot: { alignItems: "center" },
  squadShadow: { position: "absolute", bottom: 6, width: 44, height: 12, borderRadius: 22, backgroundColor: "rgba(20,30,10,0.22)" },
  buttons: { flexDirection: "row", gap: 10, marginTop: 4 },
  start: { minWidth: 200, minHeight: 48 },
  startText: { fontSize: 18 },
  reset: { minWidth: 100, minHeight: 48 },
  meta: { fontFamily: fonts.bold, fontSize: 12, color: "#3d513a", marginTop: 8 },
});
