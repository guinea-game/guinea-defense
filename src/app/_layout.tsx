import { useEffect } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { fonts as fontFiles } from "../assets/manifest";
import { colors } from "../ui/theme";
import { ViewportFrame } from "../ui/ViewportFrame";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts({ "Maplestory-Bold": fontFiles.bold, Binggrae: fontFiles.light });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ViewportFrame>
        <StatusBar hidden />
        <Stack screenOptions={{ headerShown: false, animation: "fade", contentStyle: { backgroundColor: colors.appBackground } }} />
      </ViewportFrame>
    </GestureHandlerRootView>
  );
}
