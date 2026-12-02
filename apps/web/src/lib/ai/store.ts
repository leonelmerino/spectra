// Browser storage for the AI panel (002 research.md R6). Every access is guarded: storage can be missing or blocked.

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const KEY_ITEM = 'spectra.ai.key';
export const MODEL_ITEM = 'spectra.ai.model';

/** localStorage when available, otherwise an in-memory store for this page. */
export function browserStorage(): KeyValueStorage {
  try {
    const s = globalThis.localStorage;
    const probe = '__spectra_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    const data = new Map<string, string>();
    return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
  }
}

/** Wraps get/set/remove so a storage that throws never breaks the panel. */
export function safe(storage: KeyValueStorage): KeyValueStorage {
  return {
    getItem: (k) => {
      try {
        return storage.getItem(k);
      } catch {
        return null;
      }
    },
    setItem: (k, v) => {
      try {
        storage.setItem(k, v);
      } catch {
        /* ignored: storage full or blocked */
      }
    },
    removeItem: (k) => {
      try {
        storage.removeItem(k);
      } catch {
        /* ignored */
      }
    },
  };
}
