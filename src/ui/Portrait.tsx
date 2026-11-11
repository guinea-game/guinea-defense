import { Image, View } from "react-native";

/** Shows frame 0 of a horizontal sprite strip (160px frames) at `size`. */
export function Portrait({ source, frames, size }: { source: number; frames: number; size: number }) {
  return (
    <View style={{ width: size, height: size, overflow: "hidden" }}>
      <Image source={source} resizeMode="stretch" style={{ width: size * frames, height: size }} />
    </View>
  );
}
