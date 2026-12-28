import { useCallback, useRef } from 'react';
import { useRouter, type Href } from 'expo-router';

/** Result screens leave once, including when two different action buttons are tapped. */
export function useReplaceOnce() {
  const router = useRouter();
  const leaving = useRef(false);
  return useCallback(
    (href: Href) => {
      if (leaving.current) return;
      leaving.current = true;
      router.replace(href);
    },
    [router],
  );
}
