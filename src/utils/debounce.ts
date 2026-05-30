/**
 * Returns a debounced version of the given function.
 * Subsequent calls within `delayMs` reset the timer.
 */
export function debounce<T extends (...args: never[]) => void>(
  fn: T,
  delayMs: number
): (...args: Parameters<T>) => void {
  let timer: ReturnTimeout | undefined;

  return (...args: Parameters<T>): void => {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      timer = undefined;
      fn(...args);
    }, delayMs);
  };
}

type ReturnTimeout = ReturnType<typeof setTimeout>;
