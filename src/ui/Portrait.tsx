import { useEffect, useState } from "react";
import { Image, View } from "react-native";

/** Shows a horizontal sprite strip (160px frames) at `size`, cycling frames for a live idle feel. */
export function Portrait({ source, frames, size, fps = 6, animate = true }: { source: number; frames: number; size: number; fps?: number; animate?: boolean }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!animate || frames <= 1) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % frames), 1000 / fps);
    return () => clearInterval(id);
  }, [animate, frames, fps]);
  return (
    <View style={{ width: size, height: size, overflow: "hidden" }}>
      <Image source={source} resizeMode="stretch" style={{ width: size * frames, height: size, marginLeft: -frame * size }} />
    </View>
  );
}
