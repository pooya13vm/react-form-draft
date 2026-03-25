/**
 * Synchronous storage adapter used by the draft layer.
 *
 * The optional `isAvailable` hook lets adapters communicate that reads and writes
 * should be skipped entirely, which is helpful for SSR and restricted browsers.
 */
export interface DraftStorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  isAvailable?(): boolean;
}
