import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import {
  AppIcon,
  AppText,
  Button,
  EmptyState,
  IconButton,
  InlineNotice,
  ItemCopy,
  ListSkeleton,
  uiAuditProps,
} from '@/components/ui';
import { getDdayGoalFallbackColor, useDdayGoalColors } from '@/features/dday';
import { env } from '@/config/env';
import { useAuthState } from '@/features/auth';
import { goalPlanApi } from '@/features/goals/goal-plan-api';
import { goalPlanQueryKeys } from '@/features/goals/goal-plan-query-keys';
import { readPlanGoalPreferences } from '@/features/goals/plan-goal-preferences';
import { useGoals } from '@/features/goals/use-goals';
import { getRecurrenceLabel, useCompleteTask, useReopenTask } from '@/features/tasks';
import { getUserFacingApiErrorMessage } from '@/services/api';
import { radii, sizes, spacing, typography, useAppTheme, useMobileLayout } from '@/theme';
import type { GoalPlanOccurrenceResponse, LocalDateString, TaskResponse } from '@/types';
import { formatTimeLabel } from '@/utils';

import { useChangeGoalOccurrence } from '@/features/goals/use-goal-occurrences';
import { useTaskGoalOccurrences } from '@/features/goals/use-task-goal-occurrence';
import { goalChoiceScope, projectGoalPractice } from '@/features/goals/goal-practice-projection';
import { createTodayGoalPracticeChange } from './today-goal-practice';

import { useTodayOverview } from './use-today-overview';
import { groupTodayTaskRecords } from './today-task-groups';
import {
  annotateTodayGoalTasks,
  reconcileTodayGoalOccurrence,
  todayGoalMetadata,
} from './today-goal-items';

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

export function TodayItemRow({
  task,
  goalMetadata,
  doneColor,
  completionDisabled,
  isCompleting,
  onComplete,
  onOpen,
  occurrence,
  onRefresh,
}: {
  task: TaskResponse;
  occurrence?: GoalPlanOccurrenceResponse;
  onRefresh: () => Promise<void>;
  goalMetadata?: string;
  doneColor: string;
  completionDisabled: boolean;
  isCompleting: boolean;
  onComplete: () => unknown;
  onOpen: () => void;
}) {
  const theme = useAppTheme();
  const { fontScale, width } = useMobileLayout();
  const [minimum, setMinimum] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const lock = useRef(false);
  const change = useChangeGoalOccurrence();
  const projection = projectGoalPractice(task, occurrence);
  const title = occurrence
    ? minimum && occurrence.status === 'PENDING'
      ? occurrence.snapshotMinimumActionText!
      : projection.title
    : task.title;
  const busy = isCompleting || change.isPending || checking;
  const disabled = completionDisabled || busy || failure !== null;
  const toggle = async () => {
    if (lock.current || disabled) return;
    lock.current = true;
    setChecking(true);
    try {
      if (occurrence?.status === 'RESTED')
        await change.mutateAsync({ type: 'cancel-rest', occurrence });
      else if (occurrence?.status === 'PRACTICED')
        await change.mutateAsync({ type: 'cancel-result', occurrence });
      else if (occurrence && (minimum || !occurrence.snapshotNextAction))
        await change.mutateAsync(
          createTodayGoalPracticeChange(occurrence, minimum ? 'MINIMUM' : 'STANDARD', new Date()),
        );
      else await onComplete();
      setMinimum(false);
    } catch (error) {
      if (error instanceof Error && 'status' in error && error.status === 409) setMinimum(false);
      setFailure('기록 여부를 확인하지 못했어요. 먼저 다시 확인해 주세요.');
    } finally {
      lock.current = false;
      setChecking(false);
    }
  };
  const titleLineHeight = typography.lineHeight.bodyLarge * fontScale;
  const leadingHeight = Math.max(sizes.touchTarget, titleLineHeight);
  const isSchedule = task.type === 'SCHEDULE';
  const done = task.status === 'DONE';
  const recurrenceLabel = getRecurrenceLabel(task);
  const trailingLabel = done
    ? '완료'
    : isSchedule
      ? task.allDay || !task.startAt
        ? '종일'
        : formatTimeLabel(task.startAt, { hour12: true })
      : (goalMetadata ??
        [
          recurrenceLabel?.startsWith('매주 ')
            ? recurrenceLabel.slice(3).replaceAll('·', ' · ')
            : recurrenceLabel,
          task.description?.split('\n')[0],
        ]
          .filter(Boolean)
          .join(' · '));

  return (
    <View {...uiAuditProps({ uiRow: 'today-item', uiAlign: 'title-line' })} style={styles.itemRow}>
      <Pressable
        accessibilityHint={
          done ? '완료를 취소하고 오늘 목록으로 되돌립니다.' : '이 항목을 완료합니다.'
        }
        accessibilityLabel={`${title} ${done ? '완료 취소' : '완료하기'}`}
        accessibilityRole="checkbox"
        {...uiAuditProps({ uiIcon: 'control', uiTouch: '44' })}
        accessibilityState={{ checked: done, busy, disabled }}
        aria-checked={done}
        disabled={disabled}
        hitSlop={4}
        onPress={() => void toggle()}
        style={({ pressed }) => [
          styles.leadingControl,
          { height: leadingHeight },
          pressed && { opacity: 0.55 },
        ]}
      >
        {busy ? (
          <ActivityIndicator color={theme.colors.primary} size="small" />
        ) : done ? (
          <MaterialCommunityIcons name="checkbox-marked-circle" color={doneColor} size={24} />
        ) : (
          <MaterialCommunityIcons
            name="checkbox-blank-circle-outline"
            color={theme.isDark ? theme.colors.textSecondary : '#7B8797'}
            size={24}
          />
        )}
      </Pressable>

      <View style={styles.itemContent}>
        <Pressable
          accessibilityHint="상세 화면을 엽니다."
          accessibilityLabel={`${title} 상세 보기`}
          accessibilityRole="button"
          onPress={onOpen}
          style={{ paddingTop: (leadingHeight - titleLineHeight) / 2 }}
        >
          <ItemCopy title={title} completed={done} />
        </Pressable>
        <View
          style={[
            styles.metadataRow,
            (fontScale > 1.2 || width < 360) && { flexDirection: 'column', alignItems: 'stretch' },
          ]}
        >
          <AppText variant="caption" tone="secondary" style={{ flex: 1 }}>
            {[minimum ? '작은 행동' : projection.label, trailingLabel].filter(Boolean).join(' · ')}
          </AppText>
          {occurrence?.status === 'PENDING' && occurrence.snapshotMinimumActionText ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                minimum
                  ? occurrence.snapshotNextAction
                    ? '다음 행동으로'
                    : '평소로'
                  : '작은 행동 선택'
              }
              accessibilityHint="오늘 표시할 행동만 바꾸며 아직 완료하지 않습니다."
              disabled={disabled}
              onPress={() => setMinimum((value) => !value)}
              style={styles.choice}
              {...uiAuditProps({ uiTouch: '44' })}
            >
              <AppText
                variant="label"
                style={{ color: theme.colors.primary, textDecorationLine: 'underline' }}
              >
                {minimum
                  ? occurrence.snapshotNextAction
                    ? '다음 행동으로'
                    : '평소로'
                  : '작은 행동 선택'}
              </AppText>
            </Pressable>
          ) : null}
        </View>
        {failure ? (
          <InlineNotice
            tone="danger"
            message={failure}
            action={
              <Button
                size="compact"
                variant="ghost"
                disabled={checking}
                onPress={async () => {
                  setChecking(true);
                  try {
                    await onRefresh();
                    setFailure(null);
                  } catch {
                    setFailure('기록을 확인하지 못했어요. 다시 확인해 주세요.');
                  } finally {
                    setChecking(false);
                  }
                }}
              >
                다시 확인
              </Button>
            }
          />
        ) : null}
      </View>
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
  itemRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    minHeight: 64,
  },
  leadingControl: {
    alignItems: 'center',
    justifyContent: 'center',
    width: sizes.touchTarget,
  },
  metadataRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], minHeight: 24 },
  choice: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'flex-end' },
  itemContent: {
    alignItems: 'stretch',
    borderRadius: radii.md,
    flex: 1,
    justifyContent: 'flex-start',
    minHeight: 64,
    paddingLeft: spacing[3],
    paddingRight: spacing[1],
    paddingBottom: spacing[3],
  },
  emptyIcon: {
    alignItems: 'center',
    borderRadius: radii.full,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
});
