// Web: Skia runs on CanvasKit (wasm, served from public/canvaskit.wasm). Nothing that
// touches Skia may be evaluated before it loads, so the battle module is imported lazily.
import { ActivityIndicator, View } from "react-native";
import { WithSkiaWeb } from "@shopify/react-native-skia/lib/module/web";
import { colors } from "../ui/theme";

export default function BattleEntry() {
  return (
    <WithSkiaWeb
      opts={{ locateFile: () => "/canvaskit.wasm" }}
      getComponent={() => import("../screens/BattleScreen")}
      fallback={
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.appBackground }}>
          <ActivityIndicator color={colors.cream} />
        </View>
      }
    />
  );
}
