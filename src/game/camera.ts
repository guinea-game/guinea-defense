import { MINE_FLOORS, MINE_PITCH, MINE_REAL } from "./config/mine";
import type { WallLayout } from "./wall/wallModel";

export type Camera = {
  zoom: number;
  /** World x shown at the screen's left edge. */
  x: number;
  /** Screen y of the world ground line. */
  groundY: number;
  /** Screen y of the top of the underground's grass strip. */
  floorY: number;
  /** 0 = normal view, 1 = zoomed out to show the underground. */
  depth: number;
};

export type Viewport = {
  width: number;
  height: number;
  /** Pixels reserved at the top for the HUD (sky can show behind it). */
  topInset: number;
  /** Pixels of dirt shown under the ground line (bottom UI overlays it). */
  groundBand: number;
  /** Pixels on the left hidden by the notch / Dynamic Island; the wall starts after them. */
  leftInset?: number;
  /** Extra pixels painted below `height` (behind the bottom UI); doesn't affect framing. */
  floorDepth?: number;
  /** Lift the battlefield and show the mine below it: all of it, unless realSize is set. */
  underground?: boolean;
  /** Underground view at battlefield scale instead, scrolled this far (world units) right and down. */
  realSize?: { panX: number; panY: number };
};

/** How much battlefield beyond the wall front must always stay visible. */
export const MIN_BATTLE_VIEW = 540;
const MAX_ZOOM = 1.7;
/** Pixels the grass strip reaches up over the bottom of the normal scene. */
const GROUND_OVERLAP = 24;
const UNDERGROUND_GRASS_GAP = 28; // world units from the ground line down to the grass strip
const REAL_GROUND_Y = 0.46; // ground line in the real-size mine view, before scrolling down
const SKY_MARGIN = 30; // pixels kept above the wall in the whole-mine view
/** World units from the ground line down to the bottom of the deepest floor. */
const MINE_BOTTOM = UNDERGROUND_GRASS_GAP + MINE_REAL.top + MINE_FLOORS.length * MINE_PITCH - MINE_REAL.gap;

/**
 * Zooms out just enough to fit the whole wall (any height) AND the battle lane, so a
 * taller wall never pushes monsters off-screen — it shrinks the scene instead.
 */
export function cameraTarget(layout: WallLayout, vp: Viewport): Camera {
  const groundY = vp.height - vp.groundBand;
  const zoomH = (groundY - vp.topInset) / (layout.totalHeight + 34);
  const left = vp.leftInset ?? 0;
  const zoomW = (vp.width - left) / (layout.frontX + MIN_BATTLE_VIEW + 24);
  const zoom = Math.min(zoomH, zoomW, MAX_ZOOM);
  if (!vp.underground) return { zoom, x: -16 - left / zoom, groundY, floorY: vp.height - GROUND_OVERLAP, depth: 0 };
  if (vp.realSize) {
    const y = vp.height * REAL_GROUND_Y - vp.realSize.panY * zoom;
    return { zoom, x: -16 - left / zoom + vp.realSize.panX, groundY: y, floorY: y + UNDERGROUND_GRASS_GAP * zoom, depth: 0 };
  }
  // the whole mine at once: it keeps its size, the camera backs off until all of it (and the wall) fits
  const fitW = (vp.width - left * 2 - 24) / MINE_REAL.length;
  const fitH = (vp.height - SKY_MARGIN - 4) / (MINE_BOTTOM + layout.totalHeight + 34);
  const far = Math.min(fitW, fitH);
  const y = vp.height - 4 - MINE_BOTTOM * far;
  const x = MINE_REAL.x + MINE_REAL.length / 2 - (left + (vp.width - left) / 2) / far;
  return { zoom: far, x, groundY: y, floorY: y + UNDERGROUND_GRASS_GAP * far, depth: 1 };
}

/** How far the real-size mine view can scroll, and how far one press of ◀ ▶ moves it. */
export function mineScroll(layout: WallLayout, vp: Viewport) {
  const cam = cameraTarget(layout, { ...vp, underground: true, realSize: { panX: 0, panY: 0 } });
  const viewW = vp.width / cam.zoom;
  const below = (vp.height - cam.floorY) / cam.zoom - MINE_REAL.top;
  return {
    maxX: Math.max(0, MINE_REAL.x + MINE_REAL.length + 24 - (cam.x + viewW)),
    maxY: Math.max(0, MINE_FLOORS.length * MINE_PITCH - below),
    stepX: viewW * 0.45,
  };
}

/** Exponential approach so upgrades glide instead of snapping. */
export function approachCamera(cur: Camera, target: Camera, dt: number): Camera {
  const k = 1 - Math.exp(-dt * 4);
  return {
    zoom: cur.zoom + (target.zoom - cur.zoom) * k,
    x: cur.x + (target.x - cur.x) * k,
    groundY: cur.groundY + (target.groundY - cur.groundY) * k,
    floorY: cur.floorY + (target.floorY - cur.floorY) * k,
    depth: cur.depth + (target.depth - cur.depth) * k,
  };
}

export function toScreenX(cam: Camera, x: number) {
  return (x - cam.x) * cam.zoom;
}

export function toScreenY(cam: Camera, y: number) {
  return cam.groundY - y * cam.zoom;
}
