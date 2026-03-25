import type { DraftRecord, DraftValueMap } from '../types/public';
import { safeJsonParse } from '../utils/safeJsonParse';

function isObjectLike(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function serializeDraftRecord<TValues extends DraftValueMap>(
  record: DraftRecord<TValues>,
): string | null {
  try {
    return JSON.stringify(record);
  } catch {
    return null;
  }
}

export function deserializeDraftRecord<TValues extends DraftValueMap>(
  value: string,
): DraftRecord<TValues> | null {
  const parsed = safeJsonParse<unknown>(value);

  if (!isObjectLike(parsed)) {
    return null;
  }

  if (typeof parsed.savedAt !== 'number') {
    return null;
  }

  if (parsed.version !== null && typeof parsed.version !== 'string' && parsed.version !== undefined) {
    return null;
  }

  if (!isObjectLike(parsed.values)) {
    return null;
  }

  return {
    savedAt: parsed.savedAt,
    version: typeof parsed.version === 'string' ? parsed.version : null,
    values: parsed.values as TValues,
  };
}
