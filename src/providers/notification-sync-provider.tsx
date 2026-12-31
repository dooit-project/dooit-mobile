import type { PropsWithChildren } from 'react';
import type { Href } from 'expo-router';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import {
  cancelManagedTaskNotifications,
  cancelManagedWorkspaceNotifications,
  initializeTaskNotificationResponses,
  subscribeTaskNotificationSync,
  syncUpcomingTaskNotifications,
  syncUpcomingWorkspaceNotifications,
} from '@/features/notifications';
import { getAccessToken, subscribeAccessToken } from '@/services/api';

type NotificationSync = () => Promise<unknown>;

export function createNotificationSyncRunner(sync: NotificationSync) {
  let inFlight: Promise<void> | null = null;
  let changed = false;

  async function drain() {
    do {
      changed = false;
      await sync().catch(() => undefined);
    } while (changed);
    inFlight = null;
  }

  return (reason: 'active' | 'change' = 'active') => {
    // Activation can share the current snapshot. Mutations invalidate it, even during a rerun.
    if (reason === 'change') changed = true;
    inFlight ??= drain();

    return inFlight;
  };
}

export function NotificationSyncProvider({ children }: PropsWithChildren) {
  const router = useRouter();

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    let currentToken = getAccessToken();
    let resetAccount = false;
    const runSync = createNotificationSyncRunner(async () => {
      if (resetAccount) {
        resetAccount = false;
        await Promise.allSettled([
          cancelManagedTaskNotifications(),
          cancelManagedWorkspaceNotifications(),
        ]);
      }
      if (!getAccessToken() || resetAccount) return;
      await Promise.allSettled([
        syncUpcomingTaskNotifications(),
        syncUpcomingWorkspaceNotifications(),
      ]);
    });
    const unsubscribeAccount = subscribeAccessToken((nextToken) => {
      if (nextToken === currentToken) return;
      // Retire outstanding OS writes before clearing the old account and reading the new one.
      if (currentToken) resetAccount = true;
      currentToken = nextToken;
      void runSync('change');
    });
    const unsubscribeTaskChanges = subscribeTaskNotificationSync(() => {
      void runSync('change');
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void runSync();
      }
    });
    void runSync();

    return () => {
      unsubscribeAccount();
      unsubscribeTaskChanges();
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    let disposed = false;
    let cleanup: (() => void) | undefined;

    void initializeTaskNotificationResponses(
      (taskId) => {
        router.push({ pathname: '/tasks/[taskId]', params: { taskId: String(taskId) } } as Href);
      },
      (workspaceId) => {
        router.push({
          pathname: '/workspaces/[workspaceId]',
          params: { workspaceId: String(workspaceId) },
        } as Href);
      },
    )
      .then((nextCleanup) => {
        if (disposed) {
          nextCleanup();
        } else {
          cleanup = nextCleanup;
        }
      })
      .catch(() => undefined);

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [router]);

  return children;
}
