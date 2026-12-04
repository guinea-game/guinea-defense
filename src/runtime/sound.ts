// Thin audio layer over expo-audio. Game events → sfx, with per-key throttling so a
// volley of arrows doesn't turn into noise. BGM swaps between field and boss tracks.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";

const SFX = {
  hit: require("../../assets/shared/sfx/hit.wav"),
  crit: require("../../assets/shared/sfx/crit.wav"),
  boss: require("../../assets/shared/sfx/boss_enter.wav"),
  levelup: require("../../assets/shared/sfx/levelup.wav"),
  click: require("../../assets/shared/sfx/ui_click.wav"),
  toggle: require("../../assets/shared/sfx/ui_toggle.wav"),
  clear: require("../../assets/shared/sfx/cook_done.wav"),
  start: require("../../assets/shared/sfx/cook_start.wav"),
} as const;

const BGM = {
  field: require("../../assets/shared/bgm/field-countryside.mp3"),
  boss: require("../../assets/shared/bgm/boss-countryside.mp3"),
  title: require("../../assets/shared/bgm/title-village.mp3"),
} as const;

export type SfxKey = keyof typeof SFX;
export type BgmKey = keyof typeof BGM;

const MIN_GAP: Partial<Record<SfxKey, number>> = { hit: 70, crit: 90, toggle: 60 };
const POOL = 3;

type Registry = { sfx: Map<SfxKey, AudioPlayer[]>; bgm: AudioPlayer | null; bgmKey: BgmKey | null; last: Map<SfxKey, number>; muted: boolean };
// Survive fast refresh without stacking players.
const reg = ((globalThis as { __gdAudio?: Registry }).__gdAudio ??= {
  sfx: new Map(),
  bgm: null,
  bgmKey: null,
  last: new Map(),
  muted: false,
});

setAudioModeAsync({ playsInSilentMode: true, interruptionMode: "mixWithOthers" }).catch(() => {});

// Kept apart from the game save, so "처음부터" doesn't reset it.
const MUSIC_KEY = "guinea-defense.music.v1";
// `null` until the stored choice is read — music waits, so a muted player never hears a blip.
let musicOn: boolean | null = null;

AsyncStorage.getItem(MUSIC_KEY)
  .catch(() => null)
  .then((v) => {
    if (musicOn !== null) return;
    musicOn = v !== "off";
    syncBgm();
  });

function syncBgm() {
  try {
    if (musicOn) reg.bgm?.play();
    else reg.bgm?.pause();
  } catch {}
}

export function isMusicEnabled() {
  return musicOn !== false;
}

export function setMusicEnabled(on: boolean) {
  musicOn = on;
  syncBgm();
  AsyncStorage.setItem(MUSIC_KEY, on ? "on" : "off").catch(() => {});
}

let cursor = 0;

export function playSfx(key: SfxKey, volume = 0.6) {
  if (reg.muted) return;
  const now = Date.now();
  const gap = MIN_GAP[key] ?? 0;
  if (now - (reg.last.get(key) ?? 0) < gap) return;
  reg.last.set(key, now);
  try {
    let pool = reg.sfx.get(key);
    if (!pool) {
      pool = Array.from({ length: POOL }, () => createAudioPlayer(SFX[key]));
      reg.sfx.set(key, pool);
    }
    const p = pool[cursor++ % pool.length];
    p.volume = volume;
    p.seekTo(0).catch(() => {});
    p.play();
  } catch {
    // Audio unavailable — the game stays silent.
  }
}

export function playBgm(key: BgmKey) {
  if (reg.bgmKey === key && reg.bgm) return;
  try {
    reg.bgm?.pause();
    reg.bgm?.release();
  } catch {}
  reg.bgmKey = key;
  try {
    const p = createAudioPlayer(BGM[key]);
    p.loop = true;
    p.volume = reg.muted ? 0 : 0.35;
    if (musicOn) p.play();
    reg.bgm = p;
  } catch {
    reg.bgm = null;
  }
}

export function stopBgm() {
  try {
    reg.bgm?.pause();
    reg.bgm?.release();
  } catch {}
  reg.bgm = null;
  reg.bgmKey = null;
}

export function setMuted(muted: boolean) {
  reg.muted = muted;
  if (reg.bgm) reg.bgm.volume = muted ? 0 : 0.35;
}

export function isMuted() {
  return reg.muted;
}
