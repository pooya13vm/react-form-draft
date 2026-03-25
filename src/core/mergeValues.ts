import type { DraftValueMap } from '../types/public';

function isObjectLike(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Merge restored draft values on top of the current form snapshot.
 *
 * This keeps excluded or non-persisted fields intact during restore instead of
 * replacing the entire form state with a filtered payload.
 */
export function mergeValues<TValues extends DraftValueMap>(
  base: TValues,
  override: DraftValueMap,
): TValues {
  if (!isObjectLike(base) || !isObjectLike(override)) {
    return override as TValues;
  }

  const result: DraftValueMap = { ...base };

  for (const [key, value] of Object.entries(override)) {
    const currentValue = result[key];

    if (isObjectLike(currentValue) && isObjectLike(value)) {
      result[key] = mergeValues(currentValue, value);
      continue;
    }

    result[key] = value;
  }

  return result as TValues;
}
