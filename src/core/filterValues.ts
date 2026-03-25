import type { DraftValueMap } from '../types/public';
import { cloneValueMap, getValueAtPath, removeValueAtPath, setValueAtPath } from '../utils/objectPath';

export interface FilterValuesOptions {
  include?: ReadonlyArray<string>;
  exclude?: ReadonlyArray<string>;
}

/**
 * Apply include/exclude rules to a form value object.
 *
 * Precedence is intentional: include creates the candidate subset first, then
 * exclude removes fields from that subset.
 */
export function filterValues<TValues extends DraftValueMap>(
  values: TValues,
  options: FilterValuesOptions,
): DraftValueMap {
  const { include, exclude } = options;
  const hasInclude = Boolean(include?.length);
  const hasExclude = Boolean(exclude?.length);

  let filtered: DraftValueMap = hasInclude ? {} : cloneValueMap(values);

  if (hasInclude && include) {
    for (const path of include) {
      const value = getValueAtPath(values, path);

      if (value !== undefined) {
        setValueAtPath(filtered, path, value);
      }
    }
  }

  if (hasExclude && exclude) {
    for (const path of exclude) {
      removeValueAtPath(filtered, path);
    }
  }

  return filtered;
}
