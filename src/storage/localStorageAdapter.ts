import type { DraftStorageAdapter } from './types';

import { isBrowser } from '../utils/isBrowser';

function getLocalStorage(): Storage | null {
  if (!isBrowser()) {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Safe localStorage adapter used by default by `useFormDraft`.
 *
 * Reads and writes no-op when `window.localStorage` is unavailable or throws.
 */
export function createLocalStorageAdapter(): DraftStorageAdapter {
  return {
    getItem(key) {
      const storage = getLocalStorage();

      if (storage === null) {
        return null;
      }

      try {
        return storage.getItem(key);
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      const storage = getLocalStorage();

      if (storage === null) {
        return;
      }

      try {
        storage.setItem(key, value);
      } catch {
        // Intentionally swallow storage errors so consumers never crash.
      }
    },
    removeItem(key) {
      const storage = getLocalStorage();

      if (storage === null) {
        return;
      }

      try {
        storage.removeItem(key);
      } catch {
        // Intentionally swallow storage errors so consumers never crash.
      }
    },
    isAvailable() {
      return getLocalStorage() !== null;
    },
  };
}
