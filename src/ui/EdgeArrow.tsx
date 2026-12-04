// Explicit nav button for the Battle/City/Farm pager, docked to a screen edge — a visible
// fallback alongside the swipe gesture (src/screens/WorldPager.tsx).
import { Pressable, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { playSfx } from "../runtime/sound";
import { NineSlice } from "./NineSlice";
import { kit } from "./kit";
import { colors, fonts, shadow } from "./theme";

/** `bottom` docks it that far above the parent's bottom edge instead of halfway up. */
export function EdgeArrow({ side, label, onPress, bottom }: { side: "left" | "right"; label: string; onPress: () => void; bottom?: number }) {
  // Absolute offsets ignore parent padding, so the notch / Dynamic Island inset is added here.
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      style={[styles.base, side === "left" ? { left: 10 + insets.left } : { right: 10 + insets.right }, bottom !== undefined && { top: undefined, marginTop: 0, height: 36, bottom }]}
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
  text: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
});
