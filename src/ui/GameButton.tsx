import { Pressable, StyleSheet, Text, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { NineSlice } from "./NineSlice";
import { kit } from "./kit";
import { colors, fonts, shadowSm } from "./theme";
import { playSfx } from "../runtime/sound";

export type ButtonVariant = "cream" | "green" | "beige" | "gray" | "brown";

const SLICES = {
  cream: kit.buttonCream,
  green: kit.buttonGreen,
  beige: kit.buttonBeige,
  gray: kit.buttonGray,
  brown: kit.buttonBrown,
} as const;

const LABEL: Record<ButtonVariant, string> = {
  cream: colors.ink,
  green: colors.cream,
  beige: colors.ink,
  gray: "#4f463c",
  brown: colors.ink,
};

export function GameButton({
  children,
  onPress,
  disabled = false,
  variant = "cream",
  style,
  textStyle,
  silent = false,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  silent?: boolean;
}) {
  return (
    <Pressable
      onPress={() => {
        if (!silent) playSfx("click", 0.5);
        onPress?.();
      }}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.base, style, pressed && !disabled && styles.pressed, disabled && styles.disabled]}
    >
      <NineSlice slice={SLICES[variant]} scale={0.4} />
      {typeof children === "string" ? <Text style={[styles.label, { color: LABEL[variant] }, textStyle]}>{children}</Text> : children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 32, paddingHorizontal: 10, paddingTop: 5, paddingBottom: 8, alignItems: "center", justifyContent: "center", ...shadowSm },
  pressed: { transform: [{ translateY: 2 }, { scale: 0.97 }], shadowOpacity: 0.1, shadowRadius: 1, shadowOffset: { width: 0, height: 1 } },
  disabled: { opacity: 0.5, shadowOpacity: 0 },
  label: { fontFamily: fonts.bold, fontSize: 14 },
});
