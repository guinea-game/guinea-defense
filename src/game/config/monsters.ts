import type { IngredientKind, MonsterKind } from "../types";

export type MonsterDrop = { kind: IngredientKind; chance: number; qty: [number, number] };

export type MonsterDef = {
  name: string;
  hp: number;
  speed: number;
  damage: number;
  armor: number;
  attackInterval: number;
  reward: number;
  /** Rendered size in world units (sprite box edge). */
  size: number;
  flying: boolean;
  boss: boolean;
  /** First wave it may appear in (regular mobs). */
  fromWave: number;
  /** Relative spawn weight once unlocked. */
  weight: number;
  /** Chance to also drop a Guinea City ingredient on death. */
  drop?: MonsterDrop;
};

export const MONSTERS: Record<MonsterKind, MonsterDef> = {
  slime: { name: "슬라임", hp: 30, speed: 34, damage: 4, armor: 0, attackInterval: 1.2, reward: 3, size: 62, flying: false, boss: false, fromWave: 1, weight: 4 },
  carrot: { name: "당근토끼", hp: 22, speed: 58, damage: 3, armor: 0, attackInterval: 0.9, reward: 3, size: 64, flying: false, boss: false, fromWave: 1, weight: 3, drop: { kind: "carrot", chance: 0.5, qty: [1, 2] } },
  potato: { name: "꼬마감자", hp: 62, speed: 26, damage: 7, armor: 1, attackInterval: 1.4, reward: 5, size: 62, flying: false, boss: false, fromWave: 3, weight: 3, drop: { kind: "potato", chance: 0.5, qty: [1, 2] } },
  mushroom: { name: "버섯", hp: 44, speed: 32, damage: 5, armor: 0, attackInterval: 1.2, reward: 4, size: 62, flying: false, boss: false, fromWave: 4, weight: 2, drop: { kind: "mushroom", chance: 0.5, qty: [1, 2] } },
  chick: { name: "병아리알", hp: 34, speed: 48, damage: 4, armor: 0, attackInterval: 1, reward: 4, size: 58, flying: false, boss: false, fromWave: 6, weight: 2, drop: { kind: "egg", chance: 0.5, qty: [1, 2] } },
  bee: { name: "꿀벌", hp: 26, speed: 62, damage: 3, armor: 0, attackInterval: 0.8, reward: 5, size: 54, flying: true, boss: false, fromWave: 7, weight: 2, drop: { kind: "honey", chance: 0.45, qty: [1, 2] } },
  beetle: { name: "갑옷풍뎅이", hp: 150, speed: 20, damage: 11, armor: 4, attackInterval: 1.6, reward: 10, size: 70, flying: false, boss: false, fromWave: 8, weight: 1 },
  bossPotato: { name: "감자 대장", hp: 1100, speed: 18, damage: 30, armor: 3, attackInterval: 1.8, reward: 150, size: 150, flying: false, boss: true, fromWave: 0, weight: 0 },
  bossCarrot: { name: "거대 당근", hp: 1000, speed: 22, damage: 26, armor: 2, attackInterval: 1.4, reward: 170, size: 150, flying: false, boss: true, fromWave: 0, weight: 0 },
  bossMushroom: { name: "버섯 왕", hp: 1300, speed: 17, damage: 32, armor: 4, attackInterval: 1.8, reward: 200, size: 150, flying: false, boss: true, fromWave: 0, weight: 0 },
  bossSlime: { name: "킹 슬라임", hp: 1500, speed: 16, damage: 36, armor: 3, attackInterval: 2, reward: 230, size: 160, flying: false, boss: true, fromWave: 0, weight: 0 },
  bossChick: { name: "대왕 병아리", hp: 1250, speed: 24, damage: 30, armor: 2, attackInterval: 1.3, reward: 260, size: 150, flying: false, boss: true, fromWave: 0, weight: 0 },
};

export const BOSS_ROTATION: MonsterKind[] = ["bossPotato", "bossCarrot", "bossMushroom", "bossSlime", "bossChick"];
