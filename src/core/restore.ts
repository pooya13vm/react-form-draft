import type { DraftRecord, DraftStorageAdapter, DraftValueMap } from '../types/public';

import { deserializeDraftRecord } from './serialization';

export interface LoadDraftOptions {
  key: string;
  storage: DraftStorageAdapter;
  version?: string | null;
  removeCorruptedDraft?: boolean;
}

export type LoadDraftResult<TValues extends DraftValueMap> =
  | { status: 'found'; record: DraftRecord<TValues> }
  | {
      status: 'invalid' | 'missing' | 'storage_error' | 'unavailable' | 'version_mismatch';
      record: null;
    };

export function clearDraftRecord(key: string, storage: DraftStorageAdapter): boolean {
  if (storage.isAvailable?.() === false) {
    return false;
  }

  try {
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function loadDraft<TValues extends DraftValueMap>(
  options: LoadDraftOptions,
): LoadDraftResult<TValues> {
  const { key, removeCorruptedDraft = true, storage, version } = options;

  if (storage.isAvailable?.() === false) {
    return { status: 'unavailable', record: null };
  }

  let rawValue: string | null = null;

  try {
    rawValue = storage.getItem(key);
  } catch {
    return { status: 'storage_error', record: null };
  }

  if (rawValue === null) {
    return { status: 'missing', record: null };
  }

  const draftRecord = deserializeDraftRecord<TValues>(rawValue);

  if (draftRecord === null) {
    if (removeCorruptedDraft) {
      clearDraftRecord(key, storage);
    }

    return { status: 'invalid', record: null };
  }

  if ((version ?? null) !== draftRecord.version) {
    return { status: 'version_mismatch', record: null };
  }

  return {
    status: 'found',
    record: draftRecord,
  };
}
