import { HERO_ORDER } from './config.js';
import type { HeroId, HeroProgress, SaveData } from './types.js';

const STORAGE_KEY = 'chuicat_cat_dungeon_3d_v1';

export function createDefaultHeroProgress(): Record<HeroId, HeroProgress> {
  const progress = {} as Record<HeroId, HeroProgress>;
  for (const id of HERO_ORDER) {
    progress[id] = { level: 1, canBoosts: 0 };
  }
  return progress;
}

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    stage: 1,
    highestStage: 1,
    gold: 60,
    cans: 1,
    heroProgress: createDefaultHeroProgress(),
    soundMuted: false,
  };
}

function getStorageSafe(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return null;
}

export function loadSaveData(): SaveData {
  const fallback = createDefaultSave();
  const storage = getStorageSafe();
  if (!storage) return fallback;

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const heroProgress = createDefaultHeroProgress();
    if (parsed.heroProgress && typeof parsed.heroProgress === 'object') {
      for (const id of HERO_ORDER) {
        const entry = parsed.heroProgress[id];
        if (entry && typeof entry === 'object') {
          heroProgress[id] = {
            level: Math.max(1, Math.floor(Number(entry.level) || 1)),
            canBoosts: Math.max(0, Math.floor(Number(entry.canBoosts) || 0)),
          };
        }
      }
    }
    const stage = Math.max(1, Math.floor(Number(parsed.stage) || 1));
    const highestStage = Math.max(stage, Math.floor(Number(parsed.highestStage) || stage));
    return {
      version: 1,
      stage,
      highestStage,
      gold: Math.max(0, Math.floor(Number(parsed.gold) || 0)),
      cans: Math.max(0, Math.floor(Number(parsed.cans) || 0)),
      heroProgress,
      soundMuted: Boolean(parsed.soundMuted),
    };
  } catch {
    return fallback;
  }
}

export function saveGameData(data: SaveData): void {
  const storage = getStorageSafe();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota or privacy mode errors
  }
}
