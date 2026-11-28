// Shared bottom-sheet building blocks — originally part of UpgradePanel.tsx, extracted so
// the Guinea City panels (Lab/Expedition/Restaurant) can look and feel the same way.
import type { ReactNode } from "react";
import { View, Text, StyleSheet } from "react-native";
import { GameButton } from "./GameButton";
import { NineSlice } from "./NineSlice";
import { formatGold } from "./HUD";
import { kit } from "./kit";
import { colors, fonts, shadowSm } from "./theme";

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return (
    <View style={[styles.card, style]}>
      <NineSlice slice={kit.panel} scale={0.3} />
      {children}
    </View>
  );
}

export function CostButton({
  cost,
  gold,
  label,
  onPress,
  variant = "green",
  nullLabel = "MAX",
}: {
  cost: number | null;
  gold: number;
  label: string;
  onPress: () => void;
  variant?: "green" | "cream";
  nullLabel?: string;
}) {
  const disabled = cost === null || gold < cost;
  return (
    <GameButton variant={cost === null ? "gray" : variant} disabled={disabled} onPress={onPress} style={styles.costBtn} silent>
      <Text style={[styles.costLabel, variant === "cream" && { color: colors.ink }]}>{label}</Text>
      <Text style={[styles.costValue, variant === "cream" && { color: colors.brown }]}>{cost === null ? nullLabel : `${formatGold(cost)}G`}</Text>
    </GameButton>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 12, paddingVertical: 8, gap: 2, ...shadowSm },
  costBtn: { minWidth: 88, minHeight: 34, paddingHorizontal: 12, paddingTop: 3, paddingBottom: 6 },
  costLabel: { fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  costValue: { fontFamily: fonts.bold, fontSize: 11, color: "#ffe9a8" },
});
