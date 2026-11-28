// One continuous horizontally-swipeable world, left to right: Farm | City | Battle (the
// wall faces right, toward the incoming monsters; the home front — city, then farm —
// sits behind/left of it). No pager library installed — built directly on
// react-native-gesture-handler + reanimated (both already in package.json, just not wired
// for gestures anywhere yet).
//
// Owns the single shared `World` (gold/ingredients/research/... — the same pool Battle,
// City and Farm all read and mutate) so money earned in Battle and ingredients cooked in
// the Restaurant never drift out of sync between two independently-loaded copies of the
// save. Battle keeps its own periodic autosave (src/screens/BattleScreen.tsx); since all
// three pages share one `World` object, that autosave persists City/Farm actions too.
import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, AppState, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { createWorld } from "../game/engine/world";
import * as economy from "../game/engine/economy";
import { isBossWave } from "../game/config/waves";
import { loadGame, saveGame } from "../game/save";
import type { World } from "../game/types";
import { playBgm } from "../runtime/sound";
import { colors, fonts } from "../ui/theme";
import { useViewportSize } from "../ui/ViewportFrame";
import { CityScreen } from "./CityScreen";
import { FarmScreen } from "./FarmScreen";

const FARM = 0;
const CITY = 1;
const BATTLE = 2;
const PAGE_COUNT = 3;

export function WorldPager({ battle }: { battle: (world: World, goCity: () => void) => ReactNode }) {
  const { width, height } = useViewportSize();
  const [world, setWorld] = useState<World | null>(null);
  const [page, setPage] = useState(BATTLE); // land on the wall, not the home front
  const index = useSharedValue(BATTLE);
  const translateX = useSharedValue(-BATTLE * width);

  // ── load the one shared World ──
  useEffect(() => {
    let alive = true;
    loadGame().then((save) => {
      if (!alive) return;
      const w = createWorld(save);
      // Dev-only handle for browser-driven testing (e.g. granting gold from the console).
      if (__DEV__) Object.assign(globalThis, { __gd: w, __gdEco: economy });
      setWorld(w);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Persist when backgrounded and on leave.
  useEffect(() => {
    if (!world) return;
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") saveGame(world.save);
    });
    return () => {
      sub.remove();
      saveGame(world.save);
    };
  }, [world]);

  // Battle owns wave/boss bgm transitions while it's active; returning to it (or to
  // City/Farm) just needs to resume/replace the right track.
  useEffect(() => {
    if (!world) return;
    if (page === BATTLE) playBgm(isBossWave(world.wave) ? "boss" : "field");
    else playBgm("title");
  }, [page, world]);

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-16, 16])
    .onUpdate((e) => {
      "worklet";
      const base = -index.value * width;
      const min = -(PAGE_COUNT - 1) * width;
      translateX.value = Math.min(0, Math.max(min, base + e.translationX));
    })
    .onEnd((e) => {
      "worklet";
      const dragged = translateX.value + index.value * width;
      let next = index.value;
      if (Math.abs(e.velocityX) > 400 || Math.abs(dragged) > width * 0.3) {
        next += dragged < 0 ? 1 : -1;
      }
      next = Math.min(PAGE_COUNT - 1, Math.max(0, next));
      index.value = next;
      translateX.value = withTiming(-next * width, { duration: 260 });
      runOnJS(setPage)(next);
    });

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value }] }));

  const goToPage = (next: number) => {
    const clamped = Math.min(PAGE_COUNT - 1, Math.max(0, next));
    index.value = clamped;
    // eslint-disable-next-line react-hooks/immutability -- Reanimated shared values are mutated by design; the compiler rule doesn't know that.
    translateX.value = withTiming(-clamped * width, { duration: 260 });
    setPage(clamped);
  };

  if (!world) {
    return (
      <View style={[styles.viewport, styles.loading]}>
        <ActivityIndicator color={colors.cream} />
        <Text style={styles.loadingText}>불러오는 중…</Text>
      </View>
    );
  }

  return (
    <View style={styles.viewport}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.row, { width: width * PAGE_COUNT, height }, style]}>
          <View style={[styles.page, { width, height }]}>
            <FarmScreen world={world} active={page === FARM} onBack={() => goToPage(CITY)} />
          </View>
          <View style={[styles.page, { width, height }]}>
            <CityScreen world={world} active={page === CITY} onGoBattle={() => goToPage(BATTLE)} onGoFarm={() => goToPage(FARM)} />
          </View>
          <View style={[styles.page, { width, height }]}>{battle(world, () => goToPage(CITY))}</View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: "hidden", backgroundColor: colors.appBackground },
  loading: { alignItems: "center", justifyContent: "center", gap: 10 },
  loadingText: { fontFamily: fonts.bold, color: colors.cream, fontSize: 14 },
  row: { flexDirection: "row" },
  page: { overflow: "hidden" },
});
