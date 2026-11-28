// This is a side-view mobile game, built landscape-only at a 19:9 phone aspect ratio (see
// app.json's orientation: "landscape"). Native apps get that for free from the OS
// orientation lock, but a web tab can be any shape at all — a tall desktop window, a wide
// one, a phone held portrait. Rendering straight into that raw window (as the screens used
// to, via useWindowDimensions) stretched or clipped the scene whenever the window wasn't
// already shaped like a landscape phone.
//
// On web we instead draw a virtual phone: a fixed 19:9 content box, centered, wrapped in a
// dark bezel so it visibly reads as "a phone" rather than a randomly-sized floating
// rectangle. Native is untouched — it already gets the real, correctly-locked bounds.
import { createContext, useContext, type ReactNode } from "react";
import { Platform, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { colors, fonts } from "./theme";

type Size = { width: number; height: number };

const ViewportContext = createContext<Size | null>(null);

const GAME_AR = 19 / 9;
const BEZEL = 16;
const BODY_RADIUS = 32;
const SCREEN_RADIUS = 16;

export function ViewportFrame({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();

  if (Platform.OS !== "web") return <>{children}</>;

  if (height > width) {
    return (
      <View style={styles.rotate}>
        <Text style={styles.rotateEmoji}>📱</Text>
        <Text style={styles.rotateText}>기기를 가로로 돌려주세요</Text>
      </View>
    );
  }

  const availW = Math.max(1, width - BEZEL * 2);
  const availH = Math.max(1, height - BEZEL * 2);
  let screenW = availW;
  let screenH = availW / GAME_AR;
  if (screenH > availH) {
    screenH = availH;
    screenW = availH * GAME_AR;
  }
  screenW = Math.round(screenW);
  screenH = Math.round(screenH);

  return (
    <View style={styles.outer}>
      <View style={[styles.body, { width: screenW + BEZEL * 2, height: screenH + BEZEL * 2 }]}>
        <View style={styles.camera} />
        <View style={[styles.screen, { width: screenW, height: screenH }]}>
          <ViewportContext.Provider value={{ width: screenW, height: screenH }}>{children}</ViewportContext.Provider>
        </View>
      </View>
    </View>
  );
}

/** Drop-in replacement for `useWindowDimensions()` that honors the web phone frame above. */
export function useViewportSize(): Size {
  const win = useWindowDimensions();
  const framed = useContext(ViewportContext);
  return Platform.OS === "web" && framed ? framed : { width: win.width, height: win.height };
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#15110c" },
  body: {
    backgroundColor: "#1c1c1e",
    borderRadius: BODY_RADIUS,
    padding: BEZEL,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 20,
  },
  screen: { borderRadius: SCREEN_RADIUS, overflow: "hidden" },
  // Front camera lens, on the left bezel (the phone's "top" edge once rotated to landscape).
  camera: {
    position: "absolute",
    left: BEZEL / 2 - 3,
    top: "50%",
    marginTop: -3,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#3a3a3c",
  },
  rotate: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#15110c", gap: 10 },
  rotateEmoji: { fontSize: 40 },
  rotateText: { fontFamily: fonts.bold, color: colors.cream, fontSize: 16 },
});
