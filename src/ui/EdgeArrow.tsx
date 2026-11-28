// Explicit nav button for the Battle/City/Farm pager, docked to a screen edge — a visible
// fallback alongside the swipe gesture (src/screens/WorldPager.tsx).
import { Pressable, StyleSheet, Text } from "react-native";
import { playSfx } from "../runtime/sound";
import { NineSlice } from "./NineSlice";
import { kit } from "./kit";
import { colors, fonts, shadow } from "./theme";

export function EdgeArrow({ side, label, onPress }: { side: "left" | "right"; label: string; onPress: () => void }) {
  return (
    <Pressable
      style={[styles.base, side === "left" ? styles.left : styles.right]}
      onPress={() => {
        playSfx("click", 0.4);
        onPress();
      }}
    >
      <NineSlice slice={kit.buttonCream} scale={0.32} />
      <Text style={styles.text}>
        {side === "left" ? "◀ " : ""}
        {label}
        {side === "right" ? " ▶" : ""}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { position: "absolute", top: "50%", marginTop: -17, height: 34, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", paddingBottom: 3, ...shadow },
  left: { left: 10 },
  right: { right: 10 },
  text: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
});
