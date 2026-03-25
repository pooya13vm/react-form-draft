import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import type { FieldValues } from 'react-hook-form';

import { deepEqual } from '../core/compare';
import { filterValues } from '../core/filterValues';
import { mergeValues } from '../core/mergeValues';
import { persistDraft } from '../core/persist';
import { clearDraftRecord, loadDraft } from '../core/restore';
import { createLocalStorageAdapter } from '../storage/localStorageAdapter';
import type {
  DraftMeta,
  DraftRecord,
  DraftStatus,
  DraftValueMap,
  UseFormDraftOptions,
  UseFormDraftResult,
} from '../types/public';
import { createDebouncedCallback, type DebouncedCallback } from '../utils/debounce';

function toDraftMeta(key: string, record: DraftRecord<DraftValueMap>): DraftMeta {
  return {
    key,
    savedAt: record.savedAt,
    version: record.version,
  };
}

/**
 * Persist and restore React Hook Form values as a browser draft.
 *
 * The hook defaults to manual restore mode so consuming applications can decide
 * whether to auto-restore or show their own confirmation UI.
 */
export function useFormDraft<TFieldValues extends FieldValues>(
  options: UseFormDraftOptions<TFieldValues>,
): UseFormDraftResult {
  const {
    autoRestore = false,
    clearOnSubmit = true,
    debounceMs = 500,
    exclude,
    form,
    include,
    key,
    removeCorruptedDraft = true,
    resetOptions,
    storage,
    version,
  } = options;
  const resolvedStorage = useMemo(() => storage ?? createLocalStorageAdapter(), [storage]);
  const watchedValues = useWatch({ control: form.control });
  const [draftMeta, setDraftMeta] = useState<DraftMeta | null>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const [status, setStatus] = useState<DraftStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const initializedRef = useRef(false);
  const draftRef = useRef<DraftRecord<DraftValueMap> | null>(null);
  const lastPersistedValuesRef = useRef<DraftValueMap | null>(null);
  const debouncedSaveRef = useRef<DebouncedCallback | null>(null);

  const persistCurrentValues = useCallback(
    (force: boolean): void => {
      const currentValues = form.getValues() as DraftValueMap;
      const filteredValues = filterValues(currentValues, {
        include: include as ReadonlyArray<string> | undefined,
        exclude: exclude as ReadonlyArray<string> | undefined,
      });

      if (!force && deepEqual(filteredValues, lastPersistedValuesRef.current)) {
        return;
      }

      const result = persistDraft({
        key,
        values: currentValues,
        storage: resolvedStorage,
        version,
        include: include as ReadonlyArray<string> | undefined,
        exclude: exclude as ReadonlyArray<string> | undefined,
      });

      if (!result.ok) {
        setStatus('error');
        return;
      }

      draftRef.current = result.record;
      lastPersistedValuesRef.current = result.record.values;
      setDraftMeta(toDraftMeta(key, result.record));
      setHasDraft(true);
      setLastSavedAt(result.record.savedAt);
      setStatus('saved');
    },
    [exclude, form, include, key, resolvedStorage, version],
  );

  const clearDraftState = useCallback((): void => {
    draftRef.current = null;
    lastPersistedValuesRef.current = null;
    setHasDraft(false);
    setDraftMeta(null);
    setLastSavedAt(null);
    setStatus('cleared');
  }, []);

  const clearDraft = useCallback((): void => {
    debouncedSaveRef.current?.cancel();
    clearDraftRecord(key, resolvedStorage);
    clearDraftState();
  }, [clearDraftState, key, resolvedStorage]);

  const restoreDraft = useCallback((): boolean => {
    const existingDraft = draftRef.current;

    if (existingDraft === null) {
      return false;
    }

    const mergedValues = mergeValues(
      form.getValues() as DraftValueMap,
      existingDraft.values,
    );

    form.reset(mergedValues as TFieldValues, resetOptions);
    lastPersistedValuesRef.current = existingDraft.values;
    setStatus('restored');
    return true;
  }, [form, resetOptions]);

  useEffect(() => {
    debouncedSaveRef.current?.cancel();
    debouncedSaveRef.current = createDebouncedCallback(() => {
      persistCurrentValues(false);
    }, debounceMs);

    return () => {
      debouncedSaveRef.current?.cancel();
    };
  }, [debounceMs, persistCurrentValues]);

  useEffect(() => {
    const result = loadDraft<DraftValueMap>({
      key,
      storage: resolvedStorage,
      version,
      removeCorruptedDraft,
    });

    if (result.status === 'found') {
      draftRef.current = result.record;
      lastPersistedValuesRef.current = result.record.values;
      setDraftMeta(toDraftMeta(key, result.record));
      setHasDraft(true);
      setLastSavedAt(result.record.savedAt);

      if (autoRestore) {
        const mergedValues = mergeValues(
          form.getValues() as DraftValueMap,
          result.record.values,
        );

        form.reset(mergedValues as TFieldValues, resetOptions);
        setStatus('restored');
      }
    } else if (result.status === 'invalid' || result.status === 'storage_error') {
      setStatus('error');
    }

    initializedRef.current = true;
  }, [autoRestore, form, key, removeCorruptedDraft, resetOptions, resolvedStorage, version]);

  useEffect(() => {
    if (!initializedRef.current) {
      return;
    }

    if (!form.formState.isDirty) {
      return;
    }

    debouncedSaveRef.current?.schedule();
  }, [form.formState.isDirty, watchedValues]);

  useEffect(() => {
    if (!clearOnSubmit) {
      return;
    }

    if (!form.formState.isSubmitSuccessful) {
      return;
    }

    clearDraft();
  }, [clearDraft, clearOnSubmit, form.formState.isSubmitSuccessful]);

  return {
    hasDraft,
    draftMeta,
    lastSavedAt,
    status,
    restoreDraft,
    discardDraft: clearDraft,
    clearDraft,
    saveNow: () => {
      debouncedSaveRef.current?.cancel();
      persistCurrentValues(true);
    },
  };
}
