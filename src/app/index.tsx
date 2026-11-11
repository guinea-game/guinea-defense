import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { loadGame, resetGame, saveGame } from "../game/save";
import type { SaveData } from "../game/types";
import { TIER_NAMES } from "../game/config/wall";
import { GameButton } from "../ui/GameButton";
import { StrokedText } from "../ui/StrokedText";
import { Portrait } from "../ui/Portrait";
import { icons, portraits } from "../ui/kit";
import { fonts } from "../ui/theme";
import { playBgm } from "../runtime/sound";
import { backgroundLayers } from "../assets/manifest";

export default function TitleScreen() {
  const [save, setSave] = useState<SaveData | null>(null);
  const { width, height } = useWindowDimensions();
  // Cover the screen but keep the panorama's meadow line near the bottom band.
  const panoW = Math.max(width, (height * 0.95 * 2400) / 1029);
  const panoH = (panoW * 1029) / 2400;

  useEffect(() => {
    loadGame().then(setSave);
    playBgm("title");
  }, []);

  return (
    <View style={styles.root}>
      {/* Panorama anchored to the ground band so the village/mountain always show. */}
      <Image source={backgroundLayers.panorama} resizeMode="stretch" style={[styles.panorama, { width: panoW, height: panoH, left: (width - panoW) / 2 }]} />
      <View style={styles.groundBand} />
      <View style={styles.center}>
        <View style={styles.logoRow}>
          <Image source={icons.crown} style={styles.crown} />
        </View>
        <StrokedText style={styles.logo} strokeColor="#6b3d12" strokeWidth={3}>
          기니 디펜스
        </StrokedText>
        <Text style={styles.subLogo}>Guinea Defense</Text>
        <View style={styles.squad}>
          {(["mage", "archer", "knight", "cannoneer"] as const).map((k) => (
            <Portrait key={k} source={portraits[k]} frames={4} size={78} />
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
            최고 웨이브 {save.bestWave} · {TIER_NAMES[save.wall.tier]} {save.wall.floors}층
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#2fa3f7" },
  panorama: { position: "absolute", bottom: "4%" },
  groundBand: { position: "absolute", left: 0, right: 0, bottom: 0, height: "10%", backgroundColor: "#c46a2c", borderTopWidth: 6, borderTopColor: "#8bd13a" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  logoRow: { flexDirection: "row", marginBottom: -12 },
  crown: { width: 56, height: 44, resizeMode: "contain" },
  logo: { fontFamily: fonts.bold, fontSize: 54, color: "#ffd34e" },
  subLogo: { fontFamily: fonts.bold, fontSize: 16, color: "#6b3d12", backgroundColor: "#fbe7c0", paddingHorizontal: 14, paddingVertical: 2, borderRadius: 10, overflow: "hidden", marginTop: 2 },
  squad: { flexDirection: "row", gap: 4, marginTop: 6 },
  buttons: { flexDirection: "row", gap: 10, marginTop: 4 },
  start: { minWidth: 200, minHeight: 48 },
  startText: { fontSize: 18 },
  reset: { minWidth: 100, minHeight: 48 },
  meta: { fontFamily: fonts.bold, fontSize: 12, color: "#3d513a", marginTop: 8 },
});
