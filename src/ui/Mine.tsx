// Buttons over the underground views. The mine itself is painted by the canvas
// (src/render/layers/mine.ts).
import { Image, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { mineArt } from "../assets/manifest";
import { MINE_FLOORS, MINE_PITCH } from "../game/config/mine";
import { goldPerSecond, minerCapacity, minerCost, minerCount } from "../game/engine/mine";
import { spendableGold } from "../game/engine/world";
import type { World } from "../game/types";
import { GameButton } from "./GameButton";
import { formatGold } from "./HUD";
import { colors, fonts } from "./theme";

export type MineView = "big" | "real";

export function MineViewToggle({ view, onChange, top, right }: { view: MineView; onChange: (v: MineView) => void; top: number; right: number }) {
  return (
    <Animated.View entering={FadeIn.delay(200)} style={[styles.toggle, { top, right }]}>
      {(
        [
          ["big", "크게 보기"],
          ["real", "원래 크기"],
        ] as const
      ).map(([id, text]) => (
        <GameButton key={id} variant={view === id ? "green" : "cream"} style={styles.toggleBtn} textStyle={styles.toggleText} onPress={() => onChange(id)}>
          {text}
        </GameButton>
      ))}
    </Animated.View>
  );
}

/** Buys the next floor; renders nothing once the mine is fully dug. */
export function DigButton({ world, onDig, style }: { world: World; onDig: () => void; style?: StyleProp<ViewStyle> }) {
  const depth = world.save.mine.depth;
  const floor = MINE_FLOORS[depth];
  if (!floor) return null;
  const affordable = spendableGold(world) >= floor.cost;
  return (
    <Animated.View entering={FadeIn.delay(280)} pointerEvents="box-none" style={[styles.digRow, style]}>
      <GameButton variant={affordable ? "green" : "gray"} disabled={!affordable} silent style={styles.digBtn} onPress={onDig}>
        <Image source={mineArt.pickaxe.src} style={{ width: 20 * mineArt.pickaxe.aspect, height: 20 }} />
        <Text style={[styles.digText, !affordable && styles.digTextOff]}>
          {depth + 1}층 뚫기 · {formatGold(floor.cost)}G
        </Text>
      </GameButton>
    </Animated.View>
  );
}

/** Hires one more miner guinea; shows the cost, the crew size and what they earn. */
export function HireButton({ world, onHire, top, left }: { world: World; onHire: () => void; top: number; left: number }) {
  const count = minerCount(world.save);
  const capacity = minerCapacity(world.save);
  const full = count >= capacity;
  const cost = minerCost(world.save);
  const enabled = !full && spendableGold(world) >= cost;
  const label = capacity === 0 ? "1층을 먼저 뚫어요" : full ? "광부 자리 가득" : `광부 +1 · ${formatGold(cost)}G`;
  return (
    <Animated.View entering={FadeIn.delay(200)} style={[styles.hire, { top, left }]}>
      <GameButton variant={enabled ? "green" : "gray"} disabled={!enabled} silent style={styles.digBtn} onPress={onHire}>
        <Text style={[styles.digText, !enabled && styles.digTextOff]}>{label}</Text>
      </GameButton>
      {capacity > 0 && (
        <Text style={styles.crew}>
          광부 {count}/{capacity} · 초당 {goldPerSecond(world.save).toFixed(1)}G
        </Text>
      )}
    </Animated.View>
  );
}

/** Cross-shaped scroll pad for the real-size view. */
export function MinePad({
  pan,
  max,
  stepX,
  onPan,
  right,
  bottom,
}: {
  pan: { x: number; y: number };
  max: { x: number; y: number };
  stepX: number;
  onPan: (x: number, y: number) => void;
  right: number;
  bottom: number;
}) {
  const key = (text: string, disabled: boolean, x: number, y: number, at: ViewStyle) => (
    <GameButton disabled={disabled} style={[styles.key, at]} textStyle={styles.keyText} onPress={() => onPan(x, y)}>
      {text}
    </GameButton>
  );
  return (
    <Animated.View entering={FadeIn.delay(280)} pointerEvents="box-none" style={[styles.pad, { right, bottom }]}>
      {key("▲", pan.y <= 0, pan.x, pan.y - MINE_PITCH, { left: KEY_W, top: 0 })}
      {key("◀", pan.x <= 0, pan.x - stepX, pan.y, { left: 0, top: KEY_H })}
      {key("▶", pan.x >= max.x, pan.x + stepX, pan.y, { left: KEY_W * 2, top: KEY_H })}
      {key("▼", pan.y >= max.y, pan.x, pan.y + MINE_PITCH, { left: KEY_W, top: KEY_H * 2 })}
    </Animated.View>
  );
}

const KEY_W = 40;
const KEY_H = 36;

const styles = StyleSheet.create({
  toggle: { position: "absolute", flexDirection: "row", gap: 4 },
  toggleBtn: { minHeight: 30, paddingHorizontal: 10 },
  toggleText: { fontSize: 12 },
  digRow: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  digBtn: { flexDirection: "row", gap: 6, paddingHorizontal: 16, minHeight: 34 },
  digText: { fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  digTextOff: { color: "#4f463c" },
  hire: { position: "absolute", alignItems: "flex-start", gap: 3 },
  crew: { fontFamily: fonts.bold, fontSize: 11, color: colors.cream, backgroundColor: "rgba(30,15,8,0.75)", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: "hidden" },
  pad: { position: "absolute", width: KEY_W * 3, height: KEY_H * 3 },
  key: { position: "absolute", width: KEY_W, height: KEY_H, minHeight: KEY_H, paddingHorizontal: 0 },
  keyText: { fontSize: 15 },
});
