import { useCallback, useEffect, useRef } from 'react';

const PRESS_GUARD_MS = 750;

/** Ignores repeated taps while a button action or route transition is starting. */
export function usePressGuard(onPress: () => void): () => void {
  const locked = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  return useCallback(() => {
    if (locked.current) {
      return;
    }
    locked.current = true;
    timer.current = setTimeout(() => {
      locked.current = false;
      timer.current = null;
    }, PRESS_GUARD_MS);
    onPress();
  }, [onPress]);
}
