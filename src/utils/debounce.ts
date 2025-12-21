/**
 * @file debounce.ts
 * @description Utility functions for debouncing and throttling
 */

export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number = 300
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return function (...args: Parameters<T>) {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      fn(...args);
      timeoutId = null;
    }, delay);
  };
}

export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number = 300
): (...args: Parameters<T>) => void {
  let inThrottle: boolean = false;

  return function (...args: Parameters<T>) {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
  };
}

export function debounceAdvanced<T extends (...args: any[]) => any>(
  fn: T,
  delay:  number = 300,
  options: { leading?: boolean; trailing?: boolean } = { trailing: true }
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let lastInvokeTime = 0;

  return function (...args: Parameters<T>) {
    const now = Date.now();
    const timeSinceLastInvoke = now - lastInvokeTime;

    if (! lastInvokeTime && ! options.leading) {
      lastInvokeTime = now;
    }

    if (timeSinceLastInvoke >= delay && options.leading) {
      fn(...args);
      lastInvokeTime = now;
    } else {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }

      if (options.trailing) {
        timeoutId = setTimeout(() => {
          fn(...args);
          lastInvokeTime = 0;
          timeoutId = null;
        }, delay);
      }
    }
  };
}

export function once<T extends (...args: any[]) => any>(
  fn: T
): (...args: Parameters<T>) => void {
  let called = false;
  let result: any;

  return function (...args: Parameters<T>) {
    if (!called) {
      called = true;
      result = fn(...args);
    }
    return result;
  };
}
