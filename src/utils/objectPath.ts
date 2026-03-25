import type { DraftValueMap } from '../types/public';

function isObjectLike(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNumericSegment(segment: string): boolean {
  return /^\d+$/.test(segment);
}

function cloneBranch(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => cloneBranch(item));
  }

  if (isObjectLike(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [key, cloneBranch(nestedValue)]),
    );
  }

  return value;
}

export function getPathSegments(path: string): string[] {
  return path.split('.').filter(Boolean);
}

export function getValueAtPath(source: unknown, path: string): unknown {
  const segments = getPathSegments(path);
  let current: unknown = source;

  for (const segment of segments) {
    if (Array.isArray(current) && isNumericSegment(segment)) {
      current = current[Number(segment)];
      continue;
    }

    if (!isObjectLike(current)) {
      return undefined;
    }

    current = current[segment];
  }

  return current;
}

export function setValueAtPath(target: DraftValueMap, path: string, value: unknown): void {
  const segments = getPathSegments(path);

  if (segments.length === 0) {
    return;
  }

  let current: Record<string, unknown> | unknown[] = target;

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];

    if (segment === undefined) {
      return;
    }

    const isLast = index === segments.length - 1;
    const nextSegment = segments[index + 1];
    const arrayContainer = isNumericSegment(nextSegment ?? '');

    if (Array.isArray(current)) {
      const numericIndex = Number(segment);

      if (isLast) {
        current[numericIndex] = cloneBranch(value);
        return;
      }

      const nextValue = current[numericIndex];

      if (!isObjectLike(nextValue) && !Array.isArray(nextValue)) {
        current[numericIndex] = arrayContainer ? [] : {};
      }

      current = current[numericIndex] as Record<string, unknown> | unknown[];
      continue;
    }

    if (isLast) {
      current[segment] = cloneBranch(value);
      return;
    }

    const nextValue = current[segment];

    if (!isObjectLike(nextValue) && !Array.isArray(nextValue)) {
      current[segment] = arrayContainer ? [] : {};
    }

    current = current[segment] as Record<string, unknown> | unknown[];
  }
}

export function removeValueAtPath(target: DraftValueMap, path: string): void {
  const segments = getPathSegments(path);

  if (segments.length === 0) {
    return;
  }

  let current: Record<string, unknown> | unknown[] | undefined = target;

  for (let index = 0; index < segments.length - 1; index += 1) {
    const segment = segments[index];

    if (segment === undefined) {
      return;
    }

    if (Array.isArray(current) && isNumericSegment(segment)) {
      current = current[Number(segment)] as Record<string, unknown> | unknown[] | undefined;
      continue;
    }

    if (!isObjectLike(current)) {
      return;
    }

    current = current[segment] as Record<string, unknown> | unknown[] | undefined;
  }

  const lastSegment = segments[segments.length - 1];

  if (lastSegment === undefined) {
    return;
  }

  if (Array.isArray(current) && isNumericSegment(lastSegment)) {
    current.splice(Number(lastSegment), 1);
    return;
  }

  if (isObjectLike(current)) {
    delete current[lastSegment];
  }
}

export function cloneValueMap<T extends DraftValueMap>(value: T): T {
  return cloneBranch(value) as T;
}
