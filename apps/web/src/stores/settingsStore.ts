import { create } from 'zustand';

/** Player preferences, kept in localStorage when it is available. */
export interface SettingsState {
  soundEnabled: boolean;
  volume: number;
  toggleSound: () => void;
  setVolume: (volume: number) => void;
}

const STORAGE_KEY = 'kingdom-defense:settings';

interface StoredSettings {
  soundEnabled?: boolean;
  volume?: number;
}

function load(): StoredSettings {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredSettings) : {};
  } catch {
    return {};
  }
}

function save(settings: StoredSettings): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); settings then last one session.
  }
}

const stored = load();

export const useSettingsStore = create<SettingsState>()((set, get) => ({
  soundEnabled: stored.soundEnabled ?? true,
  volume: Math.min(1, Math.max(0, stored.volume ?? 0.6)),
  toggleSound: () => {
    set({ soundEnabled: !get().soundEnabled });
    save({ soundEnabled: get().soundEnabled, volume: get().volume });
  },
  setVolume: (volume) => {
    set({ volume: Math.min(1, Math.max(0, volume)) });
    save({ soundEnabled: get().soundEnabled, volume: get().volume });
  },
}));
