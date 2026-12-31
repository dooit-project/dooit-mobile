import { Platform } from 'react-native';

import { captureSession, isCurrentSession } from '@/services/api/auth-session';
import { taskApi } from '@/features/tasks/task-api';
import type { TaskNotificationCandidateResponse } from '@/types';
import { shiftLocalDate, toApiLocalDate } from '@/utils';

import { getTaskNotificationDelivery } from './task-notification-delivery';

const NOTIFICATION_SOURCE = 'dooit-task';
const NOTIFICATION_WINDOW_DAYS = 30;
export const MAX_SCHEDULED_TASK_NOTIFICATIONS = 50;

type ScheduledTaskNotification = {
  identifier: string;
  source?: unknown;
  fingerprint?: unknown;
};

type NotificationReconcileDependencies = {
  getScheduled: () => Promise<ScheduledTaskNotification[]>;
  cancel: (identifier: string) => Promise<void>;
  schedule: (candidate: TaskNotificationCandidateResponse) => Promise<void>;
};

type NotificationCancelDependencies = {
  getScheduled: () => Promise<ScheduledTaskNotification[]>;
  cancel: (identifier: string) => Promise<void>;
};

// A rejected OS call must not leave sibling writes running into the next reconciliation.
async function finishWrites(writes: Promise<void>[]) {
  const results = await Promise.allSettled(writes);
  const failure = results.find((result) => result.status === 'rejected');
  if (failure) throw failure.reason;
}

export async function cancelManagedTaskNotifications(
  dependencies?: NotificationCancelDependencies,
) {
  if (!dependencies && Platform.OS !== 'android' && Platform.OS !== 'ios') {
    return 0;
  }

  const resolvedDependencies = dependencies ?? (await createNativeNotificationCancelDependencies());
  const scheduled = await resolvedDependencies.getScheduled();
  const managed = scheduled.filter((notification) => notification.source === NOTIFICATION_SOURCE);

  await finishWrites(
    managed.map((notification) => resolvedDependencies.cancel(notification.identifier)),
  );
  return managed.length;
}

export async function reconcileTaskNotifications(
  candidates: TaskNotificationCandidateResponse[],
  dependencies: NotificationReconcileDependencies,
  now = new Date(),
) {
  const desired = new Map<
    string,
    { candidate: TaskNotificationCandidateResponse; fingerprint: string }
  >();
  candidates
    .map((candidate) => ({ candidate, delivery: getTaskNotificationDelivery(candidate) }))
    .filter(
      ({ candidate, delivery }) =>
        !candidate.suppressLocalNotification &&
        Boolean(delivery && delivery.date.getTime() > now.getTime()),
    )
    .sort(
      (left, right) =>
        left.delivery!.date.getTime() - right.delivery!.date.getTime() ||
        left.candidate.notificationKey.localeCompare(right.candidate.notificationKey),
    )
    .slice(0, MAX_SCHEDULED_TASK_NOTIFICATIONS)
    .forEach(({ candidate }) => {
      desired.set(candidate.notificationKey, {
        candidate,
        fingerprint: getTaskNotificationFingerprint(candidate),
      });
    });
  const scheduled = await dependencies.getScheduled();
  const managed = scheduled.filter((notification) => notification.source === NOTIFICATION_SOURCE);
  const pending = new Map(desired);
  const stale = managed.filter((notification) => {
    const expected = desired.get(notification.identifier);
    if (expected && notification.fingerprint === expected.fingerprint) {
      pending.delete(notification.identifier);
      return false;
    }
    return true;
  });

  await finishWrites(stale.map((notification) => dependencies.cancel(notification.identifier)));
  await finishWrites(
    [...pending.values()].map(({ candidate }) => dependencies.schedule(candidate)),
  );

  return {
    cancelled: stale.length,
    scheduled: pending.size,
    kept: managed.length - stale.length,
  };
}

export function getTaskNotificationFingerprint(candidate: TaskNotificationCandidateResponse) {
  const delivery = getTaskNotificationDelivery(candidate);
  return delivery
    ? JSON.stringify([
        delivery.date.getTime(),
        delivery.title,
        delivery.body,
        candidate.taskId,
        candidate.notifyAt ?? null,
      ])
    : '';
}

type NativeTaskNotifications = Pick<
  typeof import('expo-notifications'),
  | 'getPermissionsAsync'
  | 'getAllScheduledNotificationsAsync'
  | 'scheduleNotificationAsync'
  | 'cancelScheduledNotificationAsync'
  | 'SchedulableTriggerInputTypes'
>;

export async function syncUpcomingTaskNotifications(
  now = new Date(),
  native?: NativeTaskNotifications,
) {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') {
    return { cancelled: 0, scheduled: 0, kept: 0 };
  }

  const session = captureSession();
  const from = toApiLocalDate(now);
  const to = shiftLocalDate(from, NOTIFICATION_WINDOW_DAYS);
  if (!to) {
    return { cancelled: 0, scheduled: 0, kept: 0 };
  }

  const Notifications = native ?? (await import('expo-notifications'));
  const permissions = await Notifications.getPermissionsAsync();
  if (!permissions.granted || !isCurrentSession(session)) {
    return { cancelled: 0, scheduled: 0, kept: 0 };
  }

  const candidates = await taskApi.getNotificationCandidates(from, to);
  if (!isCurrentSession(session)) return { cancelled: 0, scheduled: 0, kept: 0 };
  return reconcileTaskNotifications(
    candidates.filter(
      (candidate) => !candidate.task.hasImage || session.owner?.accountType === 'REGISTERED',
    ),
    {
      getScheduled: async () => {
        const scheduled = await Notifications.getAllScheduledNotificationsAsync();
        return scheduled.map((notification) => ({
          identifier: notification.identifier,
          source: notification.content.data?.source,
          fingerprint: notification.content.data?.fingerprint,
        }));
      },
      cancel: async (identifier) => {
        if (isCurrentSession(session))
          await Notifications.cancelScheduledNotificationAsync(identifier);
      },
      schedule: async (candidate) => {
        const delivery = getTaskNotificationDelivery(candidate);
        if (!delivery || !isCurrentSession(session)) {
          return;
        }

        const scheduled = await Notifications.scheduleNotificationAsync({
          identifier: candidate.notificationKey,
          content: {
            title: delivery.title,
            body: delivery.body,
            data: {
              source: NOTIFICATION_SOURCE,
              taskId: candidate.taskId,
              fingerprint: getTaskNotificationFingerprint(candidate),
            },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: delivery.date,
            channelId: Platform.OS === 'android' ? 'tasks' : undefined,
          },
        });
        if (!isCurrentSession(session))
          await Notifications.cancelScheduledNotificationAsync(scheduled);
      },
    },
    now,
  );
}

async function createNativeNotificationCancelDependencies(): Promise<NotificationCancelDependencies> {
  const Notifications = await import('expo-notifications');

  return {
    getScheduled: async () => {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      return scheduled.map((notification) => ({
        identifier: notification.identifier,
        source: notification.content.data?.source,
        fingerprint: notification.content.data?.fingerprint,
      }));
    },
    cancel: (identifier) => Notifications.cancelScheduledNotificationAsync(identifier),
  };
}
