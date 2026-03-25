import type { DraftStorageAdapter } from '../src';

export function createMemoryStorageAdapter(
  seed: Record<string, string> = {},
): DraftStorageAdapter & { snapshot(): Record<string, string> } {
  const store = new Map<string, string>(Object.entries(seed));

  return {
    getItem(key) {
      return store.get(key) ?? null;
    },
    setItem(key, value) {
      store.set(key, value);
    },
    removeItem(key) {
      store.delete(key);
    },
    isAvailable() {
      return true;
    },
    snapshot() {
      return Object.fromEntries(store.entries());
    },
  };
}
