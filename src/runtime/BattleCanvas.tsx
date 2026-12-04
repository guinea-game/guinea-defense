// Owns the frame loop: fixed-step simulation → camera easing → one Skia Picture per frame.
// Only this tiny component re-renders every frame; the HUD is fed through `onFrame`.
import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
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
        { width: vp.width, height: vp.height + (vp.floorDepth ?? 0) },
      );
      setPicture(pic);
      const events = w.events.splice(0);
      L.onFrame(w, events);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Plain JS (not a worklet) — reads camRef (JS-thread only) and calls the JS-thread onTapWorld.
  const handleTap = (lx: number, ly: number) => {
    const cam = camRef.current;
    if (!cam) return;
    onTapWorld(lx / cam.zoom + cam.x, (cam.groundY - ly) / cam.zoom);
  };

  // A GestureDetector tap (not a plain RN Pressable) so it correctly shares the gesture
  // arena with WorldPager's ancestor swipe-pan — a core Pressable's own responder/pointer
  // capture (especially on web) otherwise wins outright and the pager never sees the drag.
  const tap = Gesture.Tap()
    .maxDistance(10)
    // eslint-disable-next-line react-hooks/refs -- handleTap only dereferences camRef when this callback actually fires (a gesture event), never synchronously during render.
    .onEnd((e) => {
      "worklet";
      runOnJS(handleTap)(e.x, e.y);
    });

  return (
    <GestureDetector gesture={tap}>
      <View style={[StyleSheet.absoluteFill, { bottom: -(viewport.floorDepth ?? 0) }]}>
        <Canvas style={StyleSheet.absoluteFill}>{picture && <Picture picture={picture} />}</Canvas>
      </View>
    </GestureDetector>
  );
}
