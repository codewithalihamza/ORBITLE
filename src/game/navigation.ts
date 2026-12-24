import type { Href } from 'expo-router';

type BackCapableRouter = {
  canGoBack: () => boolean;
  back: () => void;
  replace: (href: Href) => void;
};

/** Avoids the dev warning when Back is tapped with no stack history (e.g. deep link). */
export function goBackOrHome(router: BackCapableRouter): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace('/');
}
