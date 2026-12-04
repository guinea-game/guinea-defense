// Persistence boundary. The engine itself never touches storage; it only flips
// world.dirty, and the runtime hook decides when to call saveGame().
import AsyncStorage from "@react-native-async-storage/async-storage";
import { defaultSave } from "./engine/world";
import type { SaveData } from "./types";

const KEY = "guinea-defense.save.v1";

export async function loadGame(): Promise<SaveData> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = defaultSave();
    return {
      ...base,
      ...parsed,
      wall: {
        ...base.wall,
        ...parsed.wall,
        facilities: { ...base.wall.facilities, ...parsed.wall?.facilities },
        banner: { ...base.wall.banner, ...parsed.wall?.banner },
      },
      knights: { ...base.knights, ...parsed.knights },
      slots: parsed.slots ?? base.slots,
      ingredients: { ...base.ingredients, ...parsed.ingredients },
      research: { ...base.research, ...parsed.research },
      expedition: { ...base.expedition, ...parsed.expedition },
      farm: { ...base.farm, ...parsed.farm, plots: parsed.farm?.plots ?? base.farm.plots },
      mine: { ...base.mine, ...parsed.mine },
      version: 1,
    };
  } catch {
    return defaultSave();
  }
}

export async function saveGame(save: SaveData): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage full/unavailable — progress stays in memory for this session.
  }
}

export async function resetGame(): Promise<SaveData> {
  await AsyncStorage.removeItem(KEY).catch(() => {});
  return defaultSave();
}
