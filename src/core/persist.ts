import type { DraftRecord, DraftStorageAdapter, DraftValueMap } from '../types/public';

import { filterValues } from './filterValues';
import { serializeDraftRecord } from './serialization';

export interface PersistDraftOptions<TValues extends DraftValueMap> {
  key: string;
  values: TValues;
  storage: DraftStorageAdapter;
  version?: string | null;
  include?: ReadonlyArray<string>;
  exclude?: ReadonlyArray<string>;
}

export type PersistDraftResult<TValues extends DraftValueMap> =
  | { ok: true; record: DraftRecord<TValues> }
  | { ok: false; reason: 'unavailable' | 'serialize_failed' | 'storage_failed' };

export function persistDraft<TValues extends DraftValueMap>(
  options: PersistDraftOptions<TValues>,
): PersistDraftResult<TValues> {
  const { exclude, include, key, storage, values, version } = options;

  if (storage.isAvailable?.() === false) {
    return { ok: false, reason: 'unavailable' };
  }

  const filteredValues = filterValues(values, { include, exclude }) as TValues;
  const record: DraftRecord<TValues> = {
    version: version ?? null,
    savedAt: Date.now(),
    values: filteredValues,
  };
  const serializedRecord = serializeDraftRecord(record);

  if (serializedRecord === null) {
    return { ok: false, reason: 'serialize_failed' };
  }

  try {
    storage.setItem(key, serializedRecord);
    return { ok: true, record };
  } catch {
    return { ok: false, reason: 'storage_failed' };
  }
}
