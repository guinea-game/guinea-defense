// The underground mine: floors are dug one after another, each paid for with gold.
import type { MineArt } from "../../assets/manifest";

/** x = centre across the room (0..1), h = height as a share of the room's height. */
export type MineProp = { art: MineArt; x: number; h: number; hang?: boolean };

export type MineFloor = { name: string; cost: number; props: MineProp[] };

/**
 * The mine at its real size, in world units: a floor is tall enough for a guinea to stand in
 * (units are drawn ~65 high) and much longer than the screen.
 */
export const MINE_REAL = { x: 0, length: 1920, roomH: 110, gap: 14, top: 30 } as const;
export const MINE_PITCH = MINE_REAL.roomH + MINE_REAL.gap;

/** Miner guineas: they fill the deepest dug floor first (the richest), a few per floor. */
export const MINERS = { perFloor: 4, swingSec: 2, baseCost: 100, costGrowth: 1.35 } as const;
/** Gold one miner earns per swing on each floor, top to bottom. */
export const MINE_YIELD = [1, 3, 7, 16, 36];

export const MINE_FLOORS: MineFloor[] = [
  {
    name: "갱도 입구",
    cost: 200,
    props: [
      { art: "entrance", x: 0.14, h: 0.68 },
      { art: "lampPost", x: 0.34, h: 0.62 },
      { art: "pickaxe", x: 0.56, h: 0.42 },
      { art: "rocks", x: 0.72, h: 0.32 },
      { art: "barrier", x: 0.87, h: 0.46 },
    ],
  },
  {
    name: "돌 광맥",
    cost: 800,
    props: [
      { art: "crate", x: 0.13, h: 0.4 },
      { art: "barrel", x: 0.23, h: 0.42 },
      { art: "rail", x: 0.5, h: 0.2 },
      { art: "cartStone", x: 0.5, h: 0.54 },
      { art: "rocks", x: 0.72, h: 0.4 },
      { art: "pickaxe", x: 0.86, h: 0.44 },
    ],
  },
  {
    name: "금 광맥",
    cost: 2500,
    props: [
      { art: "oreGold", x: 0.14, h: 0.52 },
      { art: "lanterns", x: 0.36, h: 0.52, hang: true },
      { art: "rail", x: 0.62, h: 0.2 },
      { art: "cartGold", x: 0.62, h: 0.54 },
      { art: "sack", x: 0.77, h: 0.38 },
      { art: "oreGold", x: 0.88, h: 0.42 },
    ],
  },
  {
    name: "수정 동굴",
    cost: 7000,
    props: [
      { art: "stalagmites", x: 0.16, h: 0.5 },
      { art: "oreBlue", x: 0.36, h: 0.54 },
      { art: "rail", x: 0.57, h: 0.2 },
      { art: "cartCrystal", x: 0.57, h: 0.56 },
      { art: "crystals", x: 0.77, h: 0.46 },
      { art: "oreBlue", x: 0.89, h: 0.36 },
    ],
  },
  {
    name: "자수정 심층",
    cost: 18000,
    props: [
      { art: "banner", x: 0.13, h: 0.66 },
      { art: "orePurple", x: 0.31, h: 0.58 },
      { art: "chest", x: 0.48, h: 0.44 },
      { art: "orePurple", x: 0.65, h: 0.42 },
      { art: "lampPost", x: 0.77, h: 0.62 },
      { art: "orePurple", x: 0.89, h: 0.52 },
    ],
  },
];
