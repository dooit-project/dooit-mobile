import { useLayoutEffect, useSyncExternalStore } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { darkTheme, lightTheme } from './theme';

// A resize can coalesce the media event. Publish one shared snapshot so that
// editing a single field cannot move just its subtree to the new palette.
const subscribers = new Set<() => void>();
let subscription: ReturnType<typeof Appearance.addChangeListener> | undefined;
let scheme = Platform.OS === 'web' ? Appearance.getColorScheme() : 'light';
const getSnapshot = () => scheme;

function syncScheme() {
  const next = Appearance.getColorScheme();
  if (scheme === next) return;
  scheme = next;
  for (const listener of [...subscribers]) listener();
}

function subscribeWeb(notify: () => void) {
  subscribers.add(notify);
  subscription ??= Appearance.addChangeListener(syncScheme);
  return () => {
    subscribers.delete(notify);
    if (subscribers.size === 0) {
      subscription?.remove();
      subscription = undefined;
    }
  };
}

function useWebScheme() {
  const snapshot = useSyncExternalStore(subscribeWeb, getSnapshot, () => 'light');
  useLayoutEffect(syncScheme);
  return snapshot;
}

const useSystemScheme = Platform.OS === 'web' ? useWebScheme : useColorScheme;

export function useAppTheme() {
  const colorScheme = useSystemScheme();

  return colorScheme === 'dark' ? darkTheme : lightTheme;
}
