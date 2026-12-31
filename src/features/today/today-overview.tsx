import { useQuery } from '@tanstack/react-query';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppIcon,
  AppText,
  Button,
  EmptyState,
  IconButton,
  InlineNotice,
  ListSkeleton,
} from '@/components/ui';
import { getDdayGoalFallbackColor, useDdayGoalColors } from '@/features/dday';
import { env } from '@/config/env';
import { useAuthState } from '@/features/auth';
import { goalPlanApi } from '@/features/goals/goal-plan-api';
import { goalPlanQueryKeys } from '@/features/goals/goal-plan-query-keys';
import { readPlanGoalPreferences } from '@/features/goals/plan-goal-preferences';
import { useGoals } from '@/features/goals/use-goals';
import { useCompleteTask, useReopenTask } from '@/features/tasks';
import { getUserFacingApiErrorMessage } from '@/services/api';
import { radii, spacing, useAppTheme } from '@/theme';
import type { GoalPlanOccurrenceResponse, LocalDateString } from '@/types';

import { useTaskGoalOccurrences } from '@/features/goals/use-task-goal-occurrence';
import { goalChoiceScope } from '@/features/goals/goal-practice-projection';
import { TodayItemRow } from './today-item-row';

import { useTodayOverview } from './use-today-overview';
import { groupTodayTaskRecords } from './today-task-groups';
import {
  annotateTodayGoalTasks,
  reconcileTodayGoalOccurrence,
  todayGoalMetadata,
} from './today-goal-items';

export { TodayItemRow } from './today-item-row';

type TodayOverviewProps = {
  date: LocalDateString;
  overview: ReturnType<typeof useTodayOverview>;
};

export function TodayOverview({ date, overview }: TodayOverviewProps) {
  const router = useRouter();
  const theme = useAppTheme();
  const auth = useAuthState();
  const goalScope =
    auth.status === 'guest' || auth.status === 'registered'
      ? JSON.stringify([env.apiMode, env.apiUrl ?? null, auth.user.id])
      : null;
  const preferences = useQuery({
    queryKey: ['today-goal-preferences', goalScope],
    queryFn: () => readPlanGoalPreferences(goalScope!),
    enabled: goalScope !== null,
  });
  const refetchPreferences = preferences.refetch;
  useFocusEffect(
    useCallback(() => {
      if (goalScope) void refetchPreferences();
    }, [goalScope, refetchPreferences]),
  );
  const goals = useGoals();
  const plans = useQuery({
    queryKey: goalPlanQueryKeys.list(),
    queryFn: ({ signal }) => goalPlanApi.list({}, signal),
    enabled: (overview.goalOccurrences?.length ?? 0) > 0,
  });
  const { todayTasks, doneTasks, isPending, error, refetch } = overview;
  const visibleTasks = [
    ...new Map([...doneTasks, ...todayTasks].map((task) => [task.id, task])).values(),
  ];
  const lookups = useTaskGoalOccurrences(visibleTasks.map((task) => task.id));
  const occurrencesByTask = new Map<number, GoalPlanOccurrenceResponse>();
  const blockedTasks = new Set<number>();
  const checkingTasks = new Set<number>();
  visibleTasks.forEach((task, index) => {
    const query = lookups[index];
    const resolved = reconcileTodayGoalOccurrence(
      date,
      task.id,
      overview.goalOccurrences ?? [],
      query?.data,
    );
    if (resolved.occurrence) occurrencesByTask.set(task.id, resolved.occurrence);
    if (query?.isPending || query?.isFetching) checkingTasks.add(task.id);
    if (
      resolved.conflict ||
      query?.isError ||
      (resolved.occurrence?.status === 'PENDING' && task.status === 'DONE')
    )
      blockedTasks.add(task.id);
  });
  const resolvedOccurrences = [...occurrencesByTask.values()];
  const lookupFailed = lookups.some((query) => query.isError);
  const completeTask = useCompleteTask(date);
  const reopenTask = useReopenTask(date);
  const [menuGoalKey, setMenuGoalKey] = useState<string | null>(null);
  const goalTitles: Record<number, string> = {};
  for (const goal of goals.data ?? []) goalTitles[goal.id] = goal.title;
  for (const occurrence of resolvedOccurrences) {
    if (occurrence.goalId !== null && occurrence.snapshotGoalTitle)
      goalTitles[occurrence.goalId] = occurrence.snapshotGoalTitle;
  }
  const groups = groupTodayTaskRecords(
    annotateTodayGoalTasks(date, todayTasks, resolvedOccurrences),
    annotateTodayGoalTasks(date, doneTasks, resolvedOccurrences),
    goalTitles,
  );
  const goalIds = groups.flatMap((group) =>
    group.goalId === null || group.goalNamespace === 'goal' ? [] : [group.goalId],
  );
  const goalColors = useDdayGoalColors(goalIds);

  const openTask = (taskId: number) => {
    router.push({ pathname: '/tasks/[taskId]', params: { taskId: String(taskId) } });
  };

  if (isPending) {
    return <ListSkeleton accessibilityLabel="오늘 정보를 불러오는 중" />;
  }

  if (error) {
    return (
      <InlineNotice
        message={getUserFacingApiErrorMessage(error)}
        title="오늘 목록을 불러오지 못했어요"
        tone="danger"
        action={
          <Button size="compact" variant="ghost" onPress={() => void refetch()}>
            다시 시도
          </Button>
        }
      />
    );
  }

  if (groups.length === 0) {
    return (
      <>
        {overview.goalOccurrenceError ? (
          <InlineNotice
            title="반복 계획을 불러오지 못했어요"
            message={getUserFacingApiErrorMessage(overview.goalOccurrenceError)}
            tone="danger"
            action={
              <Button size="compact" variant="ghost" onPress={() => void refetch()}>
                다시 시도
              </Button>
            }
          />
        ) : null}
        {!overview.goalOccurrenceError ? (
          <EmptyState
            icon={
              <View style={[styles.emptyIcon, { backgroundColor: theme.colors.primarySoft }]}>
                <AppIcon color={theme.colors.primary} name="circle" />
              </View>
            }
            title="오늘 할 일을 가볍게 남겨보세요"
            description="목표를 향한 작은 일도, 오늘만 필요한 일도 함께 둘 수 있어요."
          />
        ) : null}
      </>
    );
  }

  return (
    <View style={styles.container}>
      {groups.map((group) => {
        const groupKey = `${group.goalNamespace ?? group.kind}-${group.goalId ?? group.title}`;
        const goalColor =
          group.goalId === null
            ? theme.colors.textMuted
            : group.goalNamespace === 'goal'
              ? (preferences.data?.colors[`goal:${group.goalId}`] ??
                getDdayGoalFallbackColor(group.goalId))
              : (goalColors[String(group.goalId)] ?? getDdayGoalFallbackColor(group.goalId));
        return (
          <View
            key={groupKey}
            style={[
              styles.group,
              {
                backgroundColor:
                  group.goalId === null
                    ? theme.colors.surfaceMuted
                    : `${goalColor}${theme.isDark ? '22' : '0D'}`,
              },
            ]}
          >
            {group.goalId !== null ? (
              <View
                accessible={false}
                style={[
                  styles.goalRail,
                  {
                    backgroundColor: goalColor,
                  },
                ]}
              />
            ) : null}
            <View style={styles.groupHeader}>
              {group.goalId !== null ? (
                <View
                  style={[
                    styles.goalDot,
                    {
                      backgroundColor: goalColor,
                    },
                  ]}
                />
              ) : null}
              <AppText
                accessibilityRole="header"
                style={styles.groupTitle}
                variant="sectionTitle"
                weight="bold"
              >
                {group.title}
              </AppText>
              {group.goalId !== null ? (
                <IconButton
                  variant="plain"
                  accessibilityLabel={`${group.title} 메뉴`}
                  expanded={menuGoalKey === groupKey}
                  onPress={() => setMenuGoalKey(menuGoalKey === groupKey ? null : groupKey)}
                >
                  <AppIcon color={theme.colors.textMuted} name="more-horizontal" />
                </IconButton>
              ) : null}
            </View>
            {group.goalId !== null && menuGoalKey === groupKey ? (
              <View style={styles.menu}>
                <Button
                  size="compact"
                  variant="secondary"
                  onPress={() => {
                    setMenuGoalKey(null);
                    router.push('/plan');
                  }}
                >
                  계획으로 이동
                </Button>
                <Button size="compact" variant="ghost" onPress={() => setMenuGoalKey(null)}>
                  닫기
                </Button>
              </View>
            ) : null}

            <View style={styles.items}>
              {group.tasks.map((task) => (
                <TodayItemRow
                  key={
                    occurrencesByTask.has(task.id)
                      ? goalChoiceScope(goalScope, occurrencesByTask.get(task.id)!)
                      : `${goalScope}:${date}:${task.id}`
                  }
                  task={task}
                  occurrence={occurrencesByTask.get(task.id)}
                  onRefresh={async () => {
                    const results = await refetch();
                    const lookupResults = await Promise.all(
                      lookups.map((query) => query.refetch()),
                    );
                    if ([...results, ...lookupResults].some((result) => result.isError))
                      throw new Error('기록을 확인하지 못했어요.');
                  }}
                  goalMetadata={todayGoalMetadata(task, occurrencesByTask.get(task.id), plans.data)}
                  doneColor={goalColor}
                  completionDisabled={
                    completeTask.isPending ||
                    reopenTask.isPending ||
                    blockedTasks.has(task.id) ||
                    checkingTasks.has(task.id)
                  }
                  isCompleting={
                    checkingTasks.has(task.id) ||
                    (completeTask.isPending && completeTask.variables === task.id) ||
                    (reopenTask.isPending && reopenTask.variables === task.id)
                  }
                  onComplete={() =>
                    task.status === 'DONE'
                      ? reopenTask.mutateAsync(task.id)
                      : completeTask.mutateAsync(task.id)
                  }
                  onOpen={() => openTask(task.id)}
                />
              ))}
            </View>
          </View>
        );
      })}

      {lookupFailed || blockedTasks.size > 0 ? (
        <InlineNotice
          title="실천 기록을 확인하지 못했어요"
          message="기록과 할 일 상태를 다시 확인한 뒤 변경할 수 있어요."
          action={
            <Button
              size="compact"
              variant="ghost"
              onPress={() =>
                void (async () => {
                  await Promise.all(lookups.map((query) => query.refetch()));
                  await refetch();
                })()
              }
            >
              다시 확인
            </Button>
          }
        />
      ) : null}
      {completeTask.error ? (
        <InlineNotice message={completeTask.error.message} tone="danger" />
      ) : null}
      {reopenTask.error ? <InlineNotice message={reopenTask.error.message} tone="danger" /> : null}
      {overview.goalOccurrenceError ? (
        <InlineNotice
          title="반복 계획을 불러오지 못했어요"
          message={getUserFacingApiErrorMessage(overview.goalOccurrenceError)}
          tone="danger"
          action={
            <Button size="compact" variant="ghost" onPress={() => void refetch()}>
              다시 시도
            </Button>
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing[4],
  },
  group: {
    borderRadius: radii.xl,
    gap: 0,
    paddingBottom: spacing[2],
    paddingLeft: spacing[7],
    paddingRight: spacing[3],
    paddingTop: spacing[2],
  },
  goalRail: {
    position: 'absolute',
    left: spacing[3],
    top: spacing[3],
    bottom: spacing[3],
    width: 4,
    borderRadius: radii.full,
    opacity: 0.5,
  },
  groupHeader: {
    alignItems: 'center',
    borderRadius: radii.md,
    flexDirection: 'row',
    gap: spacing[3],
    minHeight: 44,
    paddingHorizontal: spacing[1],
  },
  menu: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  goalDot: {
    borderRadius: radii.full,
    height: 13,
    width: 13,
  },
  groupTitle: {
    flex: 1,
  },
  items: {
    gap: 0,
    marginLeft: -spacing[2],
  },
  emptyIcon: {
    alignItems: 'center',
    borderRadius: radii.full,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
});
