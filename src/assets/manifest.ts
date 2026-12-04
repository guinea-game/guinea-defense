// The ONE place that require()s game art. Metro needs static require() calls, so every
// asset is listed here with its frame layout and purpose. Paths/origins are documented
// in docs/ASSETS.md. Anything marked `null` has no art yet and is drawn procedurally.
import type { EffectKind, MonsterKind, ProjectileKind, UnitKind, WallTier } from "../game/types";

export type Strip = {
  src: number;
  frames: number;
  frameW: number;
  frameH: number;
  /** Seconds for one full cycle. */
  duration: number;
};

const strip = (src: number, frames: number, frameW = 160, frameH = frameW, duration = 0.65): Strip => ({
  src,
  frames,
  frameW,
  frameH,
  duration,
});

// ── monsters (reused from 기니 키우기, faces left) ─────────────────────────────
// assets/defense/monsters holds the ones re-cut to stand on the ground (tools/ground-mob.mjs).
type MonsterSheet = { idle: Strip; hit: Strip; die: Strip };
const mob = (idle: number, hit: number, die: number, frames = 4, dieFrames = frames, hitFrames = frames): MonsterSheet => ({
  idle: strip(idle, frames, 160, 160, 0.65),
  hit: strip(hit, hitFrames, 160, 160, 0.31),
  die: strip(die, dieFrames, 160, 160, 0.48),
});

export const monsterSprites: Record<MonsterKind, MonsterSheet> = {
  slime: mob(require("../../assets/shared/monsters/slime-idle-strip.webp"), require("../../assets/shared/monsters/slime-hit-strip.webp"), require("../../assets/shared/monsters/slime-die-strip.webp"), 5),
  carrot: mob(require("../../assets/shared/monsters/carrot-rabbit-idle-strip.webp"), require("../../assets/shared/monsters/carrot-rabbit-hit-strip.webp"), require("../../assets/shared/monsters/carrot-rabbit-die-strip.webp")),
  potato: mob(require("../../assets/shared/monsters/little-potato-idle-strip.webp"), require("../../assets/shared/monsters/little-potato-hit-strip.webp"), require("../../assets/shared/monsters/little-potato-die-strip.webp")),
  mushroom: mob(require("../../assets/defense/monsters/mushroom-idle-strip.webp"), require("../../assets/defense/monsters/mushroom-hit-strip.webp"), require("../../assets/defense/monsters/mushroom-die-strip.webp"), 5),
  chick: mob(require("../../assets/shared/monsters/chick-egg-idle-strip.webp"), require("../../assets/shared/monsters/chick-egg-hit-strip.webp"), require("../../assets/shared/monsters/chick-egg-die-strip.webp")),
  beetle: mob(require("../../assets/shared/monsters/armor-beetle-idle-strip.webp"), require("../../assets/shared/monsters/armor-beetle-hit-strip.webp"), require("../../assets/shared/monsters/armor-beetle-die-strip.webp")),
  bee: mob(require("../../assets/shared/monsters/bee-idle-strip.webp"), require("../../assets/shared/monsters/bee-hit-strip.webp"), require("../../assets/shared/monsters/bee-die-strip.webp")),
  bossPotato: mob(require("../../assets/shared/monsters/boss-potato-idle-strip.webp"), require("../../assets/shared/monsters/boss-potato-hit-strip.webp"), require("../../assets/shared/monsters/boss-potato-die-strip.webp")),
  bossCarrot: mob(require("../../assets/shared/monsters/boss-carrot-giant-idle-strip.webp"), require("../../assets/shared/monsters/boss-carrot-giant-hit-strip.webp"), require("../../assets/shared/monsters/boss-carrot-giant-die-strip.webp")),
  bossMushroom: mob(require("../../assets/defense/monsters/boss-mushroom-idle-strip.webp"), require("../../assets/defense/monsters/boss-mushroom-hit-strip.webp"), require("../../assets/defense/monsters/boss-mushroom-die-strip.webp")),
  bossSlime: mob(require("../../assets/shared/monsters/boss-slime-idle-strip.webp"), require("../../assets/shared/monsters/boss-slime-hit-strip.webp"), require("../../assets/shared/monsters/boss-slime-die-strip.webp"), 4, 5, 5),
  bossChick: mob(require("../../assets/shared/monsters/boss-chick-idle-strip.webp"), require("../../assets/shared/monsters/boss-chick-hit-strip.webp"), require("../../assets/shared/monsters/boss-chick-die-strip.webp")),
  // brought over from 기니 키우기 (tools/import-mob.mjs)
  mouse: mob(require("../../assets/defense/monsters/city-mouse-idle-strip.webp"), require("../../assets/defense/monsters/city-mouse-hit-strip.webp"), require("../../assets/defense/monsters/city-mouse-die-strip.webp")),
  crow: mob(require("../../assets/defense/monsters/thief-crow-idle-strip.webp"), require("../../assets/defense/monsters/thief-crow-hit-strip.webp"), require("../../assets/defense/monsters/thief-crow-die-strip.webp")),
  cactus: mob(require("../../assets/defense/monsters/cactus-idle-strip.webp"), require("../../assets/defense/monsters/cactus-hit-strip.webp"), require("../../assets/defense/monsters/cactus-die-strip.webp")),
  snowRabbit: mob(require("../../assets/defense/monsters/snow-rabbit-idle-strip.webp"), require("../../assets/defense/monsters/snow-rabbit-hit-strip.webp"), require("../../assets/defense/monsters/snow-rabbit-die-strip.webp")),
  ninjaFrog: mob(require("../../assets/defense/monsters/ninja-frog-idle-strip.webp"), require("../../assets/defense/monsters/ninja-frog-hit-strip.webp"), require("../../assets/defense/monsters/ninja-frog-die-strip.webp")),
  pig: mob(require("../../assets/defense/monsters/pig-grunt-idle-strip.webp"), require("../../assets/defense/monsters/pig-grunt-hit-strip.webp"), require("../../assets/defense/monsters/pig-grunt-die-strip.webp")),
  magpie: mob(require("../../assets/defense/monsters/magpie-persimmon-idle-strip.webp"), require("../../assets/defense/monsters/magpie-persimmon-hit-strip.webp"), require("../../assets/defense/monsters/magpie-persimmon-die-strip.webp")),
  salamander: mob(require("../../assets/defense/monsters/lava-salamander-idle-strip.webp"), require("../../assets/defense/monsters/lava-salamander-hit-strip.webp"), require("../../assets/defense/monsters/lava-salamander-die-strip.webp")),
  cauldron: mob(require("../../assets/defense/monsters/cauldron-idle-strip.webp"), require("../../assets/defense/monsters/cauldron-hit-strip.webp"), require("../../assets/defense/monsters/cauldron-die-strip.webp")),
  shrineFox: mob(require("../../assets/defense/monsters/shrine-fox-idle-strip.webp"), require("../../assets/defense/monsters/shrine-fox-hit-strip.webp"), require("../../assets/defense/monsters/shrine-fox-die-strip.webp")),
  bossFatCat: mob(require("../../assets/defense/monsters/boss-fatcat-idle-strip.webp"), require("../../assets/defense/monsters/boss-fatcat-hit-strip.webp"), require("../../assets/defense/monsters/boss-fatcat-die-strip.webp")),
  bossKingCrab: mob(require("../../assets/defense/monsters/boss-kingcrab-idle-strip.webp"), require("../../assets/defense/monsters/boss-kingcrab-hit-strip.webp"), require("../../assets/defense/monsters/boss-kingcrab-die-strip.webp")),
  bossPanda: mob(require("../../assets/defense/monsters/boss-bamboo-panda-idle-strip.webp"), require("../../assets/defense/monsters/boss-bamboo-panda-hit-strip.webp"), require("../../assets/defense/monsters/boss-bamboo-panda-die-strip.webp")),
  bossIceGolem: mob(require("../../assets/defense/monsters/boss-ice-golem-idle-strip.webp"), require("../../assets/defense/monsters/boss-ice-golem-hit-strip.webp"), require("../../assets/defense/monsters/boss-ice-golem-die-strip.webp")),
  bossPumpkin: mob(require("../../assets/defense/monsters/pumpkin-golem-boss-idle-strip.webp"), require("../../assets/defense/monsters/pumpkin-golem-boss-hit-strip.webp"), require("../../assets/defense/monsters/pumpkin-golem-boss-die-strip.webp")),
  bossQueenBee: mob(require("../../assets/defense/monsters/queen-bee-idle-strip.webp"), require("../../assets/defense/monsters/queen-bee-hit-strip.webp"), require("../../assets/defense/monsters/queen-bee-die-strip.webp")),
  bossDragon: mob(require("../../assets/defense/monsters/hungry-red-dragon-idle-strip.webp"), require("../../assets/defense/monsters/hungry-red-dragon-hit-strip.webp"), require("../../assets/defense/monsters/hungry-red-dragon-die-strip.webp")),
};

// ── defenders (generated with Higgsfield from the base guinea, faces right) ────
// Source grids + prompts: docs/ASSETS.md. Cut by tools/process-sheet.mjs.
type UnitSheet = { idle: Strip; attack: Strip; walk?: Strip; cheer?: Strip };
const U = (src: number, duration: number) => strip(src, 4, 160, 160, duration);
export const unitSprites: Record<UnitKind, UnitSheet> = {
  archer: {
    idle: U(require("../../assets/defense/units/archer/archer-idle-strip.webp"), 0.8),
    attack: U(require("../../assets/defense/units/archer/archer-attack-strip.webp"), 0.36),
    cheer: U(require("../../assets/defense/units/archer/archer-cheer-strip.webp"), 0.6),
  },
  cannoneer: {
    idle: U(require("../../assets/defense/units/cannoneer/cannoneer-idle-strip.webp"), 0.8),
    attack: U(require("../../assets/defense/units/cannoneer/cannoneer-attack-strip.webp"), 0.4),
    cheer: U(require("../../assets/defense/units/cannoneer/cannoneer-cheer-strip.webp"), 0.6),
  },
  mage: {
    idle: U(require("../../assets/defense/units/mage/mage-idle-strip.webp"), 0.8),
    attack: U(require("../../assets/defense/units/mage/mage-attack-strip.webp"), 0.4),
    cheer: U(require("../../assets/defense/units/mage/mage-cheer-strip.webp"), 0.6),
  },
  knight: {
    idle: U(require("../../assets/defense/units/knight/knight-idle-strip.webp"), 0.8),
    walk: U(require("../../assets/defense/units/knight/knight-walk-strip.webp"), 0.5),
    attack: U(require("../../assets/defense/units/knight/knight-attack-strip.webp"), 0.32),
  },
};

// the mine's workers: the explorer guinea from the shared set, until miners get their own art
export const minerSprite = strip(require("../../assets/shared/guinea/guinea-explorer-hamster-idle-strip.webp"), 4, 160, 160, 0.8);

// ── effects (pixelfx exports from 기니 키우기) ─────────────────────────────────
export const effectSprites: Partial<Record<EffectKind, Strip>> = {
  hit: strip(require("../../assets/shared/effects/carrot-impact-strip.webp"), 28, 128, 88, 0.4),
  magicHit: strip(require("../../assets/shared/effects/witch-hit-arcane-strip.webp"), 16, 136, 136, 0.4),
  coin: strip(require("../../assets/shared/effects/coin-spin-strip.webp"), 48, 56, 56, 0.9),
  bossBurst: strip(require("../../assets/shared/effects/mini-boss-burst-strip.webp"), 28, 216, 216, 0.95),
  explosion: strip(require("../../assets/shared/effects/execute-burst-strip.webp"), 28, 216, 136, 0.6),
};

export const projectileSprites: Partial<Record<ProjectileKind, Strip>> = {
  orb: strip(require("../../assets/shared/effects/witch-orb-arcane-strip.webp"), 24, 144, 144, 0.8),
};

// ── wall parts (Higgsfield sheets cut by tools/extract-parts.mjs; missing → procedural) ──
// Banner is drawn as flat vectors instead (src/render/layers/wall.ts) so its 4 buff colors
// never need generated art.
export type WallPart = "floor" | "battlement" | "plinth" | "gate" | "tower";
export const wallParts: Record<WallTier, Partial<Record<WallPart, number>>> = {
  0: {
    floor: require("../../assets/defense/wall/wood/floor.webp"),
    battlement: require("../../assets/defense/wall/wood/battlement.webp"),
    plinth: require("../../assets/defense/wall/wood/plinth.webp"),
    gate: require("../../assets/defense/wall/wood/gate.webp"),
    tower: require("../../assets/defense/wall/wood/tower.webp"),
  },
  1: {
    floor: require("../../assets/defense/wall/stone/floor.webp"),
    battlement: require("../../assets/defense/wall/stone/battlement.webp"),
    plinth: require("../../assets/defense/wall/stone/plinth.webp"),
    gate: require("../../assets/defense/wall/stone/gate.webp"),
    tower: require("../../assets/defense/wall/stone/tower.webp"),
  },
  2: {
    floor: require("../../assets/defense/wall/fortress/floor.webp"),
    battlement: require("../../assets/defense/wall/fortress/battlement.webp"),
    plinth: require("../../assets/defense/wall/fortress/plinth.webp"),
    gate: require("../../assets/defense/wall/fortress/gate.webp"),
    tower: require("../../assets/defense/wall/fortress/tower.webp"),
  },
  3: {
    floor: require("../../assets/defense/wall/gold/floor.webp"),
    battlement: require("../../assets/defense/wall/gold/battlement.webp"),
    plinth: require("../../assets/defense/wall/gold/plinth.webp"),
    gate: require("../../assets/defense/wall/gold/gate.webp"),
    tower: require("../../assets/defense/wall/gold/tower.webp"),
  },
};

// ── whole-fort images per floor count (index = floors - 1). Spec: src/game/config/wallStages.ts ──
export const wallStages: Partial<Record<WallTier, number[]>> = {
  0: [
    require("../../assets/defense/wall/wood/stages/stage1.webp"),
    require("../../assets/defense/wall/wood/stages/stage2.webp"),
    require("../../assets/defense/wall/wood/stages/stage3.webp"),
    require("../../assets/defense/wall/wood/stages/stage4.webp"),
  ],
};

/** Front-railing cut-outs per stage and floor ([stage][floor]), from tools/make-all-covers.mts. */
export const wallStageCovers: Partial<Record<WallTier, number[][]>> = {
  0: [
    [require("../../assets/defense/wall/wood/stages/stage1-cover0.webp")],
    [require("../../assets/defense/wall/wood/stages/stage2-cover0.webp"), require("../../assets/defense/wall/wood/stages/stage2-cover1.webp")],
    [require("../../assets/defense/wall/wood/stages/stage3-cover0.webp"), require("../../assets/defense/wall/wood/stages/stage3-cover1.webp"), require("../../assets/defense/wall/wood/stages/stage3-cover2.webp")],
    [require("../../assets/defense/wall/wood/stages/stage4-cover0.webp"), require("../../assets/defense/wall/wood/stages/stage4-cover1.webp"), require("../../assets/defense/wall/wood/stages/stage4-cover2.webp"), require("../../assets/defense/wall/wood/stages/stage4-cover3.webp")],
  ],
};

// ── background layers (side view; null → procedural fallback) ─────────────────
// panorama = sky + distant mountain + village hills + path + meadow; its bottom meets the ground strip.
// ground = grass with deep dirt under it, repeated sideways along the bottom of the scene.
export type BgLayer = "panorama" | "ground" | "sky" | "far" | "mid" | "fore";
export const backgroundLayers: Partial<Record<BgLayer, number>> = {
  panorama: require("../../assets/defense/bg/bg-panorama.webp"),
  ground: require("../../assets/defense/bg/ground.webp"),
};

// Clouds drifting over the battle panorama, cut by tools/process-clouds.mjs.
export const cloudSprites: { far: number[]; near: number[] } = {
  far: [
    require("../../assets/defense/bg/clouds/small1.webp"),
    require("../../assets/defense/bg/clouds/small4.webp"),
    require("../../assets/defense/bg/clouds/small2.webp"),
    require("../../assets/defense/bg/clouds/small5.webp"),
    require("../../assets/defense/bg/clouds/small3.webp"),
    require("../../assets/defense/bg/clouds/small6.webp"),
    require("../../assets/defense/bg/clouds/small7.webp"),
  ],
  near: [
    require("../../assets/defense/bg/clouds/big1.webp"),
    require("../../assets/defense/bg/clouds/big5.webp"),
    require("../../assets/defense/bg/clouds/big3.webp"),
    require("../../assets/defense/bg/clouds/big2.webp"),
    require("../../assets/defense/bg/clouds/big6.webp"),
    require("../../assets/defense/bg/clouds/big4.webp"),
  ],
};

// ── underground mine (cut by tools/process-mine.mjs) ──
export const mineRoom: number = require("../../assets/defense/mine/room.webp");
export const mineRock: number = require("../../assets/defense/mine/rock.webp");
export const mineArt = {
  cartStone: { src: require("../../assets/defense/mine/cart-stone.webp"), aspect: 189 / 186 },
  cartGold: { src: require("../../assets/defense/mine/cart-gold.webp"), aspect: 188 / 184 },
  cartCrystal: { src: require("../../assets/defense/mine/cart-crystal.webp"), aspect: 189 / 199 },
  rail: { src: require("../../assets/defense/mine/rail.webp"), aspect: 238 / 114 },
  barrier: { src: require("../../assets/defense/mine/barrier.webp"), aspect: 166 / 168 },
  rocks: { src: require("../../assets/defense/mine/rocks.webp"), aspect: 164 / 121 },
  oreGold: { src: require("../../assets/defense/mine/ore-gold.webp"), aspect: 149 / 160 },
  oreBlue: { src: require("../../assets/defense/mine/ore-blue.webp"), aspect: 142 / 157 },
  orePurple: { src: require("../../assets/defense/mine/ore-purple.webp"), aspect: 145 / 176 },
  pickaxe: { src: require("../../assets/defense/mine/pickaxe.webp"), aspect: 161 / 162 },
  crate: { src: require("../../assets/defense/mine/crate.webp"), aspect: 141 / 129 },
  chest: { src: require("../../assets/defense/mine/chest.webp"), aspect: 123 / 139 },
  barrel: { src: require("../../assets/defense/mine/barrel.webp"), aspect: 121 / 143 },
  sack: { src: require("../../assets/defense/mine/sack.webp"), aspect: 141 / 133 },
  lampPost: { src: require("../../assets/defense/mine/lamp-post.webp"), aspect: 159 / 217 },
  lanterns: { src: require("../../assets/defense/mine/lanterns.webp"), aspect: 337 / 194 },
  stalagmites: { src: require("../../assets/defense/mine/stalagmites.webp"), aspect: 335 / 208 },
  banner: { src: require("../../assets/defense/mine/banner.webp"), aspect: 168 / 244 },
  crystals: { src: require("../../assets/defense/mine/crystals.webp"), aspect: 117 / 141 },
  entrance: { src: require("../../assets/defense/mine/entrance.webp"), aspect: 154 / 137 },
} as const;
export type MineArt = keyof typeof mineArt;

// ── title screen background (1824x862, ~19:9 — matches the phone viewport exactly) ────
export const titleBackground = require("../../assets/defense/bg/title.webp");

export const fonts = {
  bold: require("../../assets/shared/fonts/Maplestory-Bold.ttf"),
  light: require("../../assets/shared/fonts/Binggrae.otf"),
};

/** Every image the battle renderer may draw, deduplicated. */
export function allImageSources(): number[] {
  const set = new Set<number>();
  const add = (s?: Strip) => s && set.add(s.src);
  Object.values(monsterSprites).forEach((m) => [m.idle, m.hit, m.die].forEach(add));
  Object.values(unitSprites).forEach((u) => [u.idle, u.attack, u.walk, u.cheer].forEach(add));
  Object.values(effectSprites).forEach(add);
  Object.values(projectileSprites).forEach(add);
  Object.values(wallParts).forEach((parts) => Object.values(parts).forEach((src) => src && set.add(src)));
  Object.values(wallStages).forEach((list) => list?.forEach((src) => set.add(src)));
  Object.values(wallStageCovers).forEach((stages) => stages?.forEach((list) => list.forEach((src) => set.add(src))));
  Object.values(backgroundLayers).forEach((src) => src && set.add(src));
  Object.values(cloudSprites).forEach((list) => list.forEach((src) => set.add(src)));
  set.add(mineRoom).add(mineRock).add(minerSprite.src);
  Object.values(mineArt).forEach((a) => set.add(a.src));
  return [...set];
}
