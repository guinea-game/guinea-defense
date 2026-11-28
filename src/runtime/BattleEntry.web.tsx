// Web: Skia runs on CanvasKit (wasm, served from public/canvaskit.wasm). Nothing that
// touches Skia may be evaluated before it loads, so the battle module is imported lazily.
import { ActivityIndicator, View } from "react-native";
import { WithSkiaWeb } from "@shopify/react-native-skia/lib/module/web";
import type { World } from "../game/types";
import { WorldPager } from "../screens/WorldPager";
import { colors } from "../ui/theme";

export default function BattleEntry() {
  return (
    <WorldPager
      battle={(world, goCity) => (
        <WithSkiaWeb
          opts={{ locateFile: () => "/canvaskit.wasm" }}
          getComponent={() => import("../screens/BattleScreen")}
          componentProps={{ world, onGoCity: goCity } satisfies { world: World; onGoCity: () => void }}
          fallback={
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.appBackground }}>
              <ActivityIndicator color={colors.cream} />
            </View>
          }
        />
      )}
    />
  );
}
