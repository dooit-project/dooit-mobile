import { useQuery } from '@tanstack/react-query';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import {
  AppIcon,
  AppText,
  Button,
  EmptyState,
  IconButton,
  InlineNotice,
  ListSkeleton,
  Screen,
} from '@/components/ui';
import { uiAuditProps } from '@/components/ui/ui-audit-props';
import { env } from '@/config/env';
import { useAuthState } from '@/features/auth';
import { getWeekDates } from '@/features/calendar/calendar-date';
import { getDdayGoalFallbackColor, useDdayGoalColors } from '@/features/dday';
import { ddayApi } from '@/features/dday/dday-api';
import { ddayQueryKeys } from '@/features/dday/dday-query-keys';
import { goalApi } from '@/features/goals/goal-api';
import { goalQueryKeys } from '@/features/goals/goal-query-keys';
import { projectGoalPractice } from '@/features/goals/goal-practice-projection';
import { parsePlanGoalKey } from '@/features/goals/plan-goal-navigation';
import { type PlanGoalKey, readPlanGoalPreferences } from '@/features/goals/plan-goal-preferences';
import { useTaskGoalOccurrences } from '@/features/goals/use-task-goal-occurrence';
import { getUserFacingApiErrorMessage } from '@/services/api';
import { useAppToday } from '@/services/time/use-app-today';
import { radii, spacing, useAppTheme } from '@/theme';
import type { GoalPlanOccurrenceResponse } from '@/types';
import { formatDateLabel, shiftLocalDate } from '@/utils';

import {
  type CompletedEvidenceGroup,
  completedRecords,
  getCompletedEvidence,
} from './completed-evidence';
import { useCompletedWeek } from './use-completed-week';
import { filterEvidenceByGoal } from './filter-evidence-by-goal';
import { formatReviewWeek } from './format-review-week';

const RECORD_BATCH_SIZE = 20;
const MAX_CONCURRENT_LOOKUPS = 6;

export function WeeklyEvidenceOverview() {
  const auth = useAuthState();
  if (auth.status !== 'registered' && auth.status !== 'guest') {
    return <ListSkeleton accessibilityLabel="주간 완료 기록을 불러오는 중" />;
  }
  const scope = JSON.stringify([env.apiMode, env.apiUrl ?? null, auth.user.id]);
  return <MemberWeek key={scope} scope={scope} />;
}

function MemberWeek({ scope }: { scope: string }) {
  const router = useRouter();
  const { goal } = useLocalSearchParams<{ goal?: string | string[] }>();
  const selectedGoal = parsePlanGoalKey(goal);
  const theme = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const [dateWidth, setDateWidth] = useState(0);
  const today = useAppToday();
  const [browsedDate, setBrowsedDate] = useState<string | null>(null);
  const [currentWeekFocused, setCurrentWeekFocused] = useState(false);
  const selectedDate = browsedDate ?? today;
  const week = useCompletedWeek(selectedDate, scope);
  const start = week.days[0]?.date ?? selectedDate;
  const end = week.days.at(-1)?.date ?? selectedDate;
  const isCurrentWeek = start <= today && today <= end;
  const records = completedRecords(week.days);
  const moveWeek = (offset: number) => {
    const next = shiftLocalDate(selectedDate, offset);
    if (next) {
      const nextWeek = getWeekDates(next);
      setBrowsedDate(nextWeek.includes(today) ? null : next);
    }
  };
  const isEmpty = !week.isPending && !week.error && records.length === 0;

  return (
    <Screen
      scroll
      safeAreaEdges={['left', 'right']}
      contentContainerStyle={[styles.screen, isEmpty && styles.emptyScreen]}
    >
      <View style={styles.weekNavigation}>
        <View style={[styles.navigationSide, width <= 360 && styles.narrowNavigationSide]} />
        <View
          {...uiAuditProps({ uiRow: 'review-week-navigation', uiAlign: 'text-block' })}
          style={styles.rangeNavigation}
        >
          <IconButton
            accessibilityLabel="이전 주 기록 보기"
            onPress={() => moveWeek(-7)}
            style={styles.arrow}
          >
            <View {...uiAuditProps({ uiIcon: 'glyph' })}>
              <AppIcon name="chevron-left" color={theme.colors.textSecondary} />
            </View>
          </IconButton>
          <View
            style={styles.dateSlot}
            onLayout={(event) => setDateWidth(event.nativeEvent.layout.width)}
          >
            <AppText
              {...uiAuditProps({ uiText: 'block' })}
              accessibilityLabel={`${formatDateLabel(start, { dateStyle: 'full' })}부터 ${formatDateLabel(end, { dateStyle: 'full' })}까지`}
              variant="label"
              weight="semibold"
              align="center"
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatReviewWeek(start, end, today, dateWidth / fontScale)}
            </AppText>
          </View>
          <IconButton
            accessibilityLabel="다음 주 기록 보기"
            disabled={isCurrentWeek}
            onPress={() => moveWeek(7)}
            style={styles.arrow}
          >
            <View {...uiAuditProps({ uiIcon: 'glyph' })}>
              <AppIcon name="chevron-right" color={theme.colors.textSecondary} />
            </View>
          </IconButton>
        </View>
        <Pressable
          {...uiAuditProps({ uiTouch: '44' })}
          accessibilityLabel="이번 주로 이동"
          accessibilityRole="button"
          accessibilityState={{ disabled: isCurrentWeek }}
          disabled={isCurrentWeek}
          onBlur={() => setCurrentWeekFocused(false)}
          onFocus={() => setCurrentWeekFocused(true)}
          onPress={() => setBrowsedDate(null)}
          style={[styles.currentWeek, width <= 360 && styles.narrowCurrentWeek]}
        >
          {({ pressed }) => (
            <View
              style={[
                styles.currentWeekOutline,
                width <= 360 && styles.narrowCurrentWeekOutline,
                {
                  backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
                  borderColor: currentWeekFocused ? theme.colors.text : theme.colors.borderStrong,
                  opacity: isCurrentWeek ? 0.5 : 1,
                },
              ]}
            >
              <AppText tone="secondary" variant="caption" weight="semibold">
                이번 주
              </AppText>
            </View>
          )}
        </Pressable>
      </View>

      {goal !== undefined ? (
        <View style={styles.filterBar}>
          <AppText variant="sectionTitle" weight="bold" style={styles.rangeLabel}>
            {selectedGoal ? '목표별 기록' : '목표를 찾을 수 없어요'}
          </AppText>
          <Button
            variant="ghost"
            size="compact"
            onPress={() => router.setParams({ goal: undefined })}
          >
            전체 기록 보기
          </Button>
        </View>
      ) : null}
      {goal !== undefined && !selectedGoal ? (
        <InlineNotice message="목표가 없거나 사용할 수 없어요. 전체 기록을 확인해 주세요." />
      ) : week.isPending ? (
        <ListSkeleton accessibilityLabel="주간 완료 기록을 불러오는 중" />
      ) : week.error ? (
        <InlineNotice
          title="완료 기록을 불러오지 못했어요"
          message={getUserFacingApiErrorMessage(week.error)}
          tone="danger"
          action={
            <Button variant="ghost" size="compact" onPress={() => void week.refetch()}>
              다시 시도
            </Button>
          }
        />
      ) : records.length ? (
        <View style={styles.evidence}>
          {!selectedGoal ? (
            <AppText accessibilityRole="header" variant="sectionTitle" weight="bold">
              {isCurrentWeek ? '이번 주' : '이 주'}에 남긴 기록
            </AppText>
          ) : null}
          <EvidenceList key={start} records={records} scope={scope} selectedGoal={selectedGoal} />
        </View>
      ) : selectedGoal ? (
        <EmptyGoalWeek goal={selectedGoal} scope={scope} />
      ) : (
        <View style={styles.emptyArea}>
          <EmptyState
            title={`${isCurrentWeek ? '이번 주' : '이 주'}에 저장된 완료 기록이 없어요`}
            description="다른 주의 기록을 살펴보거나 오늘의 할 일로 돌아갈 수 있어요."
            primaryAction={
              <Button variant="outline" onPress={() => router.replace('/')}>
                오늘로 가기
              </Button>
            }
          />
        </View>
      )}
    </Screen>
  );
}

// Only look up a current title when no historical group can supply one.
function EmptyGoalWeek({ goal, scope }: { goal: PlanGoalKey; scope: string }) {
  const id = Number(goal.slice(5));
  const legacy = goal.startsWith('dday:');
  const title = useQuery({
    queryKey: [...(legacy ? ddayQueryKeys.list() : goalQueryKeys.list()), scope],
    queryFn: async ({ signal }) => (legacy ? ddayApi.list(signal) : goalApi.list(signal)),
    select: (rows) => rows.find((row) => row.id === id)?.title,
  });
  if (title.isPending) return <ListSkeleton accessibilityLabel="목표를 확인하는 중" />;
  if (title.isError) {
    return (
      <Button variant="ghost" onPress={() => void title.refetch()}>
        목표 이름 다시 확인
      </Button>
    );
  }
  if (!title.data)
    return <InlineNotice message="목표가 없거나 사용할 수 없어요. 전체 기록을 확인해 주세요." />;
  return (
    <EmptyState
      title={title.data}
      description="이 주에 완료한 기록이 없어요. 다른 주의 기록이나 전체 기록을 살펴볼 수 있어요."
    />
  );
}

function useEvidenceMetadata(scope: string, needsTitles: boolean) {
  const goals = useQuery({
    queryKey: [...goalQueryKeys.list(), scope],
    queryFn: ({ signal }) => goalApi.list(signal),
    enabled: needsTitles,
  });
  const preferences = useQuery({
    queryKey: ['today-goal-preferences', scope],
    queryFn: () => readPlanGoalPreferences(scope),
  });
  const refreshColors = preferences.refetch;
  const refreshGoals = goals.refetch;
  useFocusEffect(
    useCallback(() => {
      void refreshColors();
      if (needsTitles) void refreshGoals();
    }, [refreshColors, refreshGoals, needsTitles]),
  );

  return { goals, preferences };
}

function EvidenceList({
  records,
  scope,
  selectedGoal,
}: {
  records: ReturnType<typeof completedRecords>;
  scope: string;
  selectedGoal: PlanGoalKey | null;
}) {
  const theme = useAppTheme();
  const queries = useTaskGoalOccurrences(
    records.map(({ task }) => task.id),
    MAX_CONCURRENT_LOOKUPS,
  );
  const lookups = new Map<number, GoalPlanOccurrenceResponse | null>();
  records.forEach(({ task }, index) => {
    const query = queries[index];
    if (!query.isError && query.data !== undefined) lookups.set(task.id, query.data);
  });
  const needsTitles = records.some(({ task }) => {
    const row = lookups.get(task.id);
    if (row === undefined) return false;
    return row ? row.goalId != null && !row.snapshotGoalTitle?.trim() : task.linkedGoalId != null;
  });
  const { goals, preferences } = useEvidenceMetadata(scope, needsTitles);
  const groups = filterEvidenceByGoal(
    getCompletedEvidence(records, lookups, goals.data ?? []),
    selectedGoal,
  );
  const colors = useDdayGoalColors(
    groups.flatMap(({ key }) => (key?.startsWith('dday:') ? [Number(key.slice(5))] : [])),
  );
  const failed = queries.filter((query) => query.isError);
  if (queries.some((query) => query.isPending))
    return <ListSkeleton accessibilityLabel="실천 기록을 확인하는 중" />;
  return (
    <>
      {needsTitles && goals.isError && groups.length ? (
        <Button variant="ghost" size="compact" onPress={() => void goals.refetch()}>
          목표 이름 다시 확인
        </Button>
      ) : null}
      {failed.length ? (
        <Button
          variant="ghost"
          size="compact"
          onPress={() => void Promise.all(failed.map((query) => query.refetch()))}
        >
          실천 기록 다시 확인
        </Button>
      ) : null}
      {selectedGoal && !groups.length && !failed.length ? (
        <EmptyGoalWeek goal={selectedGoal} scope={scope} />
      ) : null}
      {groups.map((group) => {
        const key = group.key;
        const color =
          !key || key === 'unresolved'
            ? theme.colors.textMuted
            : ((key.startsWith('goal:') ? preferences.data?.colors[key] : colors[key.slice(5)]) ??
              getDdayGoalFallbackColor(Number(key.slice(5))));
        return (
          <EvidenceGroup
            key={key ?? 'unlinked'}
            group={group}
            color={color}
            filtered={!!selectedGoal}
          />
        );
      })}
    </>
  );
}

function EvidenceGroup({
  group,
  color,
  filtered,
}: {
  group: CompletedEvidenceGroup;
  color: string;
  filtered: boolean;
}) {
  const router = useRouter();
  const theme = useAppTheme();
  const [visibleCount, setVisibleCount] = useState(RECORD_BATCH_SIZE);
  const [focusedId, setFocusedId] = useState<number | null>(null);
  const remaining = Math.max(0, group.records.length - visibleCount);
  const visible = group.records.slice(0, visibleCount);

  return (
    <View style={styles.group}>
      <View style={styles.groupHeading}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <View style={styles.groupTitle}>
          <AppText accessibilityRole="header" variant="sectionTitle" weight="bold">
            {group.title}
          </AppText>
          <AppText tone="secondary" variant="label">
            완료 기록 {group.records.length}개 · {group.activeDays}일
          </AppText>
        </View>
        {!filtered && group.key && group.key !== 'unresolved' ? (
          <Button
            variant="ghost"
            size="compact"
            accessibilityLabel={`${group.title} 목표 기록만 보기`}
            onPress={() => router.setParams({ goal: group.key })}
          >
            이 목표만 보기
          </Button>
        ) : null}
      </View>
      <View style={styles.records}>
        {visible.map(({ task, date, occurrence }) => {
          const practice = occurrence ? projectGoalPractice(task, occurrence) : null;
          const title = practice?.title ?? task.title;
          return (
            <Pressable
              {...uiAuditProps({ uiRow: 'review-record', uiAlign: 'text-block', uiTouch: '44' })}
              key={task.id}
              accessibilityRole="button"
              accessibilityLabel={`${title}, ${formatDateLabel(date, { dateStyle: 'full' })} 완료 기록`}
              accessibilityHint="원본 할 일 상세를 엽니다"
              onFocus={() => setFocusedId(task.id)}
              onBlur={() => setFocusedId(null)}
              onPress={() =>
                router.push({ pathname: '/tasks/[taskId]', params: { taskId: String(task.id) } })
              }
              style={({ pressed }) => [
                styles.record,
                {
                  backgroundColor:
                    pressed || focusedId === task.id ? theme.colors.primarySoft : 'transparent',
                  borderColor: focusedId === task.id ? theme.colors.primary : 'transparent',
                },
              ]}
            >
              <View {...uiAuditProps({ uiText: 'block' })} style={styles.recordCopy}>
                <AppText>{title}</AppText>
                {practice?.label ? (
                  <AppText variant="label" tone="secondary">
                    {practice.label}
                  </AppText>
                ) : null}
                {occurrence === undefined ? (
                  <AppText tone="secondary">실천 기록을 확인하지 못했어요</AppText>
                ) : null}
                <AppText variant="label" tone="secondary">
                  {formatDateLabel(date, { month: 'numeric', day: 'numeric', weekday: 'short' })}
                </AppText>
              </View>
              <AppIcon name="chevron-right" size="meta" color={theme.colors.textMuted} />
            </Pressable>
          );
        })}
        {remaining > 0 ? (
          <Button
            variant="ghost"
            accessibilityLabel={`${group.title}의 남은 기록 ${remaining}개 중 더 보기`}
            onPress={() => setVisibleCount((count) => count + RECORD_BATCH_SIZE)}
          >
            더 보기 ({remaining}개)
          </Button>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: 0, gap: spacing[5] },
  emptyScreen: { flexGrow: 1 },
  emptyArea: { flexGrow: 1, justifyContent: 'center' },
  weekNavigation: { flexDirection: 'row', alignItems: 'center' },
  navigationSide: { width: 54 },
  narrowNavigationSide: { width: 36 },
  rangeNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minWidth: 0,
    columnGap: 2,
  },
  rangeLabel: { flexShrink: 1 },
  dateSlot: { flex: 1, minWidth: 0 },
  arrow: { backgroundColor: 'transparent' },
  currentWeek: { width: 54, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' },
  narrowCurrentWeek: { width: 56 },
  currentWeekOutline: {
    borderWidth: 1,
    borderRadius: radii.md,
    minHeight: 32,
    paddingHorizontal: spacing[1],
    alignItems: 'center',
    justifyContent: 'center',
  },
  narrowCurrentWeekOutline: { paddingHorizontal: 6 },
  evidence: { gap: spacing[4] },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  group: { gap: spacing[2] },
  groupHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3] },
  dot: { height: 10, width: 10, borderRadius: 5, marginTop: 8 },
  groupTitle: { flex: 1, gap: spacing[1] },
  records: { paddingLeft: spacing[4] },
  record: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing[3],
    rowGap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[2],
    borderWidth: 1,
    borderRadius: radii.sm,
  },
  recordCopy: { flex: 1, minWidth: 0, gap: spacing[1] },
});
