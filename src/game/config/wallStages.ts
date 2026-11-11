// Whole-fort art per floor count: upgrading floors swaps the entire image (1층 → 4층).
// Numbers are pixels on each stage image at its native scale (all four stages were cut
// 1:1 from one generated sheet, so they share a scale and an identical ground floor).
// STAGE_SCALE converts px → world units. Game logic reads this for slots, the wall front
// and height; the renderer only draws the image and re-draws `cover` bands over units.
import type { WallTier } from "../types";

/** [left, right, bottom, top] in px, y measured up from the image bottom. */
export type PxBand = [number, number, number, number];

export type StageFloor = {
  /** Feet height (px) of defenders on this floor. */
  feet: number;
  /** Defender x positions (px). */
  slots: number[];
  /** The railing/stakes in front of those defenders, redrawn over their legs. */
  cover: PxBand;
};

export type StageSpec = {
  w: number;
  h: number;
  floors: StageFloor[];
  /** Lookout hut: where the 망루 facility's extra defender stands. */
  hut: { x: number; feet: number; cover?: PxBand };
};

export type StageSet = {
  /** px of the front face (gate's right edge) and the gate's left edge — same in every stage. */
  front: number;
  gateLeft: number;
  stages: StageSpec[];
};

export const STAGE_SCALE = 0.34;

// The top floor's band starts right of the lookout hut so the hut's frame is never drawn
// over the 망루 defender. Cover bands start just above the stake/merlon tips; the drawn cover is a cut-out of
// only the front railing (tools/make-covers.mjs), so defenders stand at the deck line
// and show through the gaps.
const F1: StageFloor = { feet: 200, slots: [290, 430], cover: [150, 560, 186, 266] };

export const STAGED_WALLS: Partial<Record<WallTier, StageSet>> = {
  0: {
    front: 628,
    gateLeft: 505,
    stages: [
      { w: 636, h: 448, floors: [{ feet: 200, slots: [280, 420], cover: [275, 525, 186, 266] }], hut: { x: 160, feet: 205 } },
      { w: 640, h: 628, floors: [F1, { feet: 330, slots: [360, 490], cover: [280, 590, 322, 425] }], hut: { x: 165, feet: 335 } },
      {
        w: 648,
        h: 804,
        floors: [F1, { feet: 330, slots: [440, 565], cover: [140, 610, 322, 425] }, { feet: 510, slots: [300, 420], cover: [290, 500, 502, 575] }],
        hut: { x: 170, feet: 515 },
      },
      {
        w: 648,
        h: 1000,
        floors: [
          F1,
          { feet: 330, slots: [440, 570], cover: [140, 610, 322, 428] },
          { feet: 510, slots: [430, 560], cover: [140, 615, 502, 608] },
          { feet: 712, slots: [300, 375], cover: [265, 410, 704, 768] },
        ],
        hut: { x: 160, feet: 725 },
      },
    ],
  },
};
