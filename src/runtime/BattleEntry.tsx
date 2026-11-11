// Native: Skia is ready at startup, so the battle renders directly.
// BattleEntry.web.tsx loads CanvasKit first. (Kept outside src/app because Expo Router
// bundles every route file on every platform, which would drag CanvasKit into native.)
import BattleScreen from "../screens/BattleScreen";

export default BattleScreen;
