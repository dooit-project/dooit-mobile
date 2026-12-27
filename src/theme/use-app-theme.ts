import { useSyncExternalStore } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { darkTheme, lightTheme } from './theme';

// RN Web re-subscribes each component after every render. A parent update can
// remove child listeners during the same media event. Read one live snapshot.
const subscribers = new Set<() => void>();
let subscription: ReturnType<typeof Appearance.addChangeListener> | undefined;

function subscribeWeb(notify: () => void) {
  subscribers.add(notify);
  subscription ??= Appearance.addChangeListener(() => {
    for (const listener of [...subscribers]) listener();
  });
  return () => {
    subscribers.delete(notify);
    if (subscribers.size === 0) {
      subscription?.remove();
      subscription = undefined;
    }
  };
}

function useWebScheme() {
  return useSyncExternalStore(subscribeWeb, Appearance.getColorScheme, () => 'light');
}

const useSystemScheme = Platform.OS === 'web' ? useWebScheme : useColorScheme;

export function useAppTheme() {
  const colorScheme = useSystemScheme();

  return colorScheme === 'dark' ? darkTheme : lightTheme;
}
