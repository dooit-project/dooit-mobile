import { useIsFocused } from 'expo-router';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { View } from 'react-native';

import { acquireInertElements } from '@/components/ui/modal-isolation';

// Inactive tabs stay mounted on Web. aria-hidden alone allows keyboard entry.
export function TabScene({ children }: { children: ReactNode }) {
  const focused = useIsFocused();
  const scene = useRef<View>(null);
  useLayoutEffect(() => {
    if (focused || !scene.current) return;
    return acquireInertElements([scene.current as unknown as HTMLElement]);
  }, [focused]);
  return (
    <View ref={scene} aria-hidden={!focused || undefined} style={{ flex: 1 }}>
      {children}
    </View>
  );
}
