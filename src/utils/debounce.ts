export interface DebouncedCallback {
  schedule(): void;
  flush(): void;
  cancel(): void;
}

export function createDebouncedCallback(
  callback: () => void,
  waitMs: number,
): DebouncedCallback {
  let timerId: ReturnType<typeof setTimeout> | null = null;

  const clear = (): void => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };

  return {
    schedule() {
      clear();
      timerId = setTimeout(() => {
        timerId = null;
        callback();
      }, waitMs);
    },
    flush() {
      if (timerId === null) {
        callback();
        return;
      }

      clear();
      callback();
    },
    cancel() {
      clear();
    },
  };
}
