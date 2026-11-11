// Owns the frame loop: fixed-step simulation → camera easing → one Skia Picture per frame.
// Only this tiny component re-renders every frame; the HUD is fed through `onFrame`.
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Canvas, Picture, Skia, createPicture, type SkPicture, type SkTypeface } from "@shopify/react-native-skia";
import { approachCamera, cameraTarget, type Camera, type Viewport } from "../game/camera";
import { FIXED_DT, step } from "../game/engine/step";
import type { GameEvent, World } from "../game/types";
import type { ImageBank } from "../render/images";
import { drawWorld, type DrawOptions } from "../render/drawWorld";

type Props = {
  world: World;
  bank: ImageBank;
  typeface: SkTypeface | null;
  viewport: Viewport;
  drawOptions: DrawOptions;
  onFrame: (world: World, events: GameEvent[]) => void;
  onTapWorld: (x: number, y: number) => void;
};

const MAX_FRAME_DT = 0.1;

export function BattleCanvas({ world, bank, typeface, viewport, drawOptions, onFrame, onTapWorld }: Props) {
  const [picture, setPicture] = useState<SkPicture | null>(null);
  const fonts = useMemo(
    () => ({
      font: typeface ? Skia.Font(typeface, 15) : Skia.Font(undefined, 15),
      fontBig: typeface ? Skia.Font(typeface, 22) : Skia.Font(undefined, 22),
    }),
    [typeface],
  );

  // Everything the loop reads lives in refs so the loop itself never restarts.
  const live = useRef({ world, bank, viewport, drawOptions, onFrame, fonts });
  useEffect(() => {
    live.current = { world, bank, viewport, drawOptions, onFrame, fonts };
  });
  const camRef = useRef<Camera | null>(null);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    let acc = 0;
    const t0 = Date.now();
    const frame = (now: number) => {
      const L = live.current;
      const w = L.world;
      const dt = last ? Math.min(MAX_FRAME_DT, (now - last) / 1000) : 0;
      last = now;
      if (!w.paused) {
        acc += dt * w.speed;
        let guard = 0;
        while (acc >= FIXED_DT && guard++ < 12) {
          step(w, FIXED_DT);
          acc -= FIXED_DT;
        }
        if (guard >= 12) acc = 0;
      }
      const target = cameraTarget(w.layout, L.viewport);
      camRef.current = camRef.current ? approachCamera(camRef.current, target, dt) : target;
      const cam = camRef.current;
      const vp = L.viewport;
      const pic = createPicture(
        (canvas) => {
          drawWorld({ canvas, cam, vp, bank: L.bank, font: L.fonts.font, fontBig: L.fonts.fontBig, t: (Date.now() - t0) / 1000 }, w, L.drawOptions);
        },
        { width: vp.width, height: vp.height },
      );
      setPicture(pic);
      const events = w.events.splice(0);
      L.onFrame(w, events);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <Pressable
      style={StyleSheet.absoluteFill}
      onPress={(e) => {
        const cam = camRef.current;
        if (!cam) return;
        // Native fills locationX/Y; react-native-web leaves them undefined and hands over
        // the DOM event, whose offsetX/Y are relative to the canvas (same origin as here).
        const ne = e.nativeEvent as { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number };
        const lx = ne.locationX ?? ne.offsetX;
        const ly = ne.locationY ?? ne.offsetY;
        if (lx === undefined || ly === undefined) return;
        onTapWorld(lx / cam.zoom + cam.x, (cam.groundY - ly) / cam.zoom);
      }}
    >
      <Canvas style={StyleSheet.absoluteFill}>{picture && <Picture picture={picture} />}</Canvas>
    </Pressable>
  );
}
