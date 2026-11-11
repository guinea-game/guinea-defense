import type { WallLayout } from "./wall/wallModel";

export type Camera = {
  zoom: number;
  /** World x shown at the screen's left edge. */
  x: number;
  /** Screen y of the world ground line. */
  groundY: number;
};

export type Viewport = {
  width: number;
  height: number;
  /** Pixels reserved at the top for the HUD (sky can show behind it). */
  topInset: number;
  /** Pixels of dirt shown under the ground line (bottom UI overlays it). */
  groundBand: number;
};

/** How much battlefield beyond the wall front must always stay visible. */
export const MIN_BATTLE_VIEW = 540;
const MAX_ZOOM = 1.7;

/**
 * Zooms out just enough to fit the whole wall (any height) AND the battle lane, so a
 * taller wall never pushes monsters off-screen — it shrinks the scene instead.
 */
export function cameraTarget(layout: WallLayout, vp: Viewport): Camera {
  const groundY = vp.height - vp.groundBand;
  const zoomH = (groundY - vp.topInset) / (layout.totalHeight + 34);
  const zoomW = vp.width / (layout.frontX + MIN_BATTLE_VIEW + 24);
  const zoom = Math.min(zoomH, zoomW, MAX_ZOOM);
  return { zoom, x: -16, groundY };
}

/** Exponential approach so upgrades glide instead of snapping. */
export function approachCamera(cur: Camera, target: Camera, dt: number): Camera {
  const k = 1 - Math.exp(-dt * 4);
  return {
    zoom: cur.zoom + (target.zoom - cur.zoom) * k,
    x: cur.x + (target.x - cur.x) * k,
    groundY: cur.groundY + (target.groundY - cur.groundY) * k,
  };
}

export function toScreenX(cam: Camera, x: number) {
  return (x - cam.x) * cam.zoom;
}

export function toScreenY(cam: Camera, y: number) {
  return cam.groundY - y * cam.zoom;
}
