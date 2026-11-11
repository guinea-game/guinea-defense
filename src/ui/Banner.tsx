import { StyleSheet, View } from "react-native";
import Animated, { FadeOut, ZoomIn } from "react-native-reanimated";
import { StrokedText } from "./StrokedText";
import { fonts } from "./theme";

export type BannerData = { id: number; title: string; sub?: string; tone: "wave" | "boss" | "clear" | "defeat" | "evolve" };

const TONES = {
  wave: { color: "#fff9e9", stroke: "#4a392d", bg: "rgba(61,81,58,0.78)" },
  boss: { color: "#ffd0c4", stroke: "#5a140c", bg: "rgba(140,30,20,0.82)" },
  clear: { color: "#ffe27a", stroke: "#4a392d", bg: "rgba(74,57,45,0.75)" },
  defeat: { color: "#ffffff", stroke: "#2a1d14", bg: "rgba(40,30,25,0.85)" },
  evolve: { color: "#fff4c8", stroke: "#6b4a10", bg: "rgba(184,134,42,0.85)" },
} as const;

export function Banner({ banner }: { banner: BannerData }) {
  const t = TONES[banner.tone];
  return (
    <View style={styles.wrap} pointerEvents="none">
      <Animated.View key={banner.id} entering={ZoomIn.springify().damping(12)} exiting={FadeOut} style={[styles.band, { backgroundColor: t.bg }]}>
        <StrokedText style={[styles.title, { color: t.color }]} strokeColor={t.stroke} strokeWidth={2}>
          {banner.title}
        </StrokedText>
        {banner.sub ? (
          <StrokedText style={[styles.sub, { color: t.color }]} strokeColor={t.stroke} strokeWidth={1}>
            {banner.sub}
          </StrokedText>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, top: "28%", alignItems: "center" },
  band: { paddingHorizontal: 40, paddingVertical: 10, borderRadius: 18, alignItems: "center", borderWidth: 3, borderColor: "rgba(255,255,255,0.35)" },
  title: { fontFamily: fonts.bold, fontSize: 30 },
  sub: { fontFamily: fonts.bold, fontSize: 14, marginTop: 2 },
});
