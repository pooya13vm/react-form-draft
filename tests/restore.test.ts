import { describe, expect, it } from 'vitest';

import { clearDraftRecord, loadDraft } from '../src/core/restore';
import type { DraftStorageAdapter } from '../src/storage/types';
import { createMemoryStorageAdapter } from './helpers';

describe('restore helpers', () => {
  it('restores a valid draft', () => {
    const storage = createMemoryStorageAdapter({
      'draft:user': JSON.stringify({
        version: 'v1',
        savedAt: 123,
        values: { firstName: 'Ada' },
      }),
    });

    const result = loadDraft({
      key: 'draft:user',
      storage,
      version: 'v1',
    });

    expect(result.status).toBe('found');
    expect(result.record).toEqual({
      version: 'v1',
      savedAt: 123,
      values: { firstName: 'Ada' },
    });
  });

  it('ignores invalid JSON safely and removes the corrupted draft by default', () => {
    const storage = createMemoryStorageAdapter({
      'draft:user': '{broken-json',
    });

    const result = loadDraft({
      key: 'draft:user',
      storage,
    });

    expect(result).toEqual({
      status: 'invalid',
      record: null,
    });
    expect(storage.getItem('draft:user')).toBeNull();
  });

  it('ignores version mismatches without removing the stored draft', () => {
    const storage = createMemoryStorageAdapter({
      'draft:user': JSON.stringify({
        version: 'v1',
        savedAt: 123,
        values: { firstName: 'Ada' },
      }),
    });

    const result = loadDraft({
      key: 'draft:user',
      storage,
      version: 'v2',
    });

    expect(result).toEqual({
      status: 'version_mismatch',
      record: null,
    });
    expect(storage.getItem('draft:user')).not.toBeNull();
  });

  it('fails safely when storage throws', () => {
    const storage: DraftStorageAdapter = {
      getItem() {
        throw new Error('denied');
      },
      setItem() {
        throw new Error('denied');
      },
      removeItem() {
        throw new Error('denied');
      },
      isAvailable() {
        return true;
      },
    };

    expect(loadDraft({ key: 'draft:user', storage })).toEqual({
      status: 'storage_error',
      record: null,
    });
    expect(clearDraftRecord('draft:user', storage)).toBe(false);
  });
});
