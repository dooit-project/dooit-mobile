import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import {
  AddItemRow,
  AppText,
  Button,
  EmptyState,
  InlineNotice,
  ListSkeleton,
} from '@/components/ui';
import { ScheduleCard, TaskCard, useCompleteTask } from '@/features/tasks';
import { getUserFacingApiErrorMessage } from '@/services/api';
import { radii, spacing, useAppTheme } from '@/theme';
import type { LocalDateString, TaskResponse } from '@/types';
import { formatDateLabel } from '@/utils';

import { useTaskGoalOccurrences } from '@/features/goals/use-task-goal-occurrence';
import { projectGoalPractice } from '@/features/goals/goal-practice-projection';

import { useCalendarDayTasks } from './use-calendar-day-tasks';

type CalendarDayTasksProps = {
  date: LocalDateString;
};

export function CalendarDayTasks({ date }: CalendarDayTasksProps) {
  const router = useRouter();
  const theme = useAppTheme();
  const completeTask = useCompleteTask(date);
  const query = useCalendarDayTasks(date);
  const { scheduledTasks, doneTasks } = query;
  const tasks = [...scheduledTasks, ...doneTasks];
  const hasTasks = tasks.length > 0;
  const dateLabel = formatDateLabel(date, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });
  const openTask = (taskId: number) => {
    router.push({ pathname: '/tasks/[taskId]', params: { taskId: String(taskId) } });
  };
  const addSchedule = () => {
    if (Platform.OS === 'web' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    router.push({ pathname: '/tasks/new', params: { date, type: 'SCHEDULE', fromCalendar: '1' } });
  };

  return (
    <View style={styles.container}>
      {query.isFetching && !query.isPending ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={theme.colors.primary} size="small" />
        </View>
      ) : null}

      {completeTask.error ? (
        <InlineNotice message={completeTask.error.message} tone="danger" />
      ) : null}

      {query.isPending ? (
        <ListSkeleton accessibilityLabel={`${dateLabel} 항목을 불러오는 중`} count={2} />
      ) : query.error ? (
        <InlineNotice
          action={
            <Button size="compact" variant="ghost" onPress={() => void query.refetch()}>
              다시 시도
            </Button>
          }
          message={getUserFacingApiErrorMessage(query.error)}
          title="이 날짜의 항목을 불러오지 못했어요"
          tone="danger"
        />
      ) : !hasTasks ? (
        <EmptyState
          icon={
            <View style={[styles.emptyIcon, { backgroundColor: theme.colors.primarySoft }]}>
              <SymbolView
                name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }}
                size={22}
                tintColor={theme.colors.primary}
              />
            </View>
          }
          title="예정된 항목이 없어요"
          description="선택한 날짜에는 아직 일정이나 할 일이 없어요."
          primaryAction={<Button onPress={addSchedule}>이 날짜에 일정 추가</Button>}
        />
      ) : (
        <>
          {scheduledTasks.length > 0 ? (
            <TaskSection
              completingTaskId={completeTask.isPending ? completeTask.variables : undefined}
              referenceDate={date}
              title="예정"
              tasks={scheduledTasks}
              onComplete={(taskId) => completeTask.mutate(taskId)}
              onOpen={(taskId) => openTask(taskId)}
            />
          ) : null}
          {doneTasks.length > 0 ? (
            <TaskSection
              referenceDate={date}
              title="완료"
              tasks={doneTasks}
              onOpen={(taskId) => openTask(taskId)}
            />
          ) : null}
          <AddItemRow tone="primary" onPress={addSchedule}>
            이 날짜에 일정 추가
          </AddItemRow>
        </>
      )}
    </View>
  );
}

type TaskSectionProps = {
  referenceDate: LocalDateString;
  title: string;
  tasks: TaskResponse[];
  completingTaskId?: number;
  onComplete?: (taskId: number) => void;
  onOpen: (taskId: number) => void;
};

function TaskSection({
  referenceDate,
  title,
  tasks,
  completingTaskId,
  onComplete,
  onOpen,
}: TaskSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeading}>
        <AppText variant="label" weight="bold">
          {title}
        </AppText>
        <AppText tone="secondary" variant="caption" weight="semibold">
          {tasks.length}개
        </AppText>
      </View>
      <View style={styles.taskList}>
        {tasks.map((task) =>
          task.type === 'SCHEDULE' ? (
            <ScheduleCard
              completionDisabled={completingTaskId !== undefined}
              isCompleting={completingTaskId === task.id}
              key={task.id}
              referenceDate={referenceDate}
              task={task}
              onComplete={onComplete ? () => onComplete(task.id) : undefined}
              onOpen={() => onOpen(task.id)}
            />
          ) : (
            <CalendarPracticeTask
              completionDisabled={completingTaskId !== undefined}
              isCompleting={completingTaskId === task.id}
              key={task.id}
              task={task}
              onComplete={onComplete ? () => onComplete(task.id) : undefined}
              onOpen={() => onOpen(task.id)}
            />
          ),
        )}
      </View>
    </View>
  );
}

function CalendarPracticeTask(props: React.ComponentProps<typeof TaskCard>) {
  const [query] = useTaskGoalOccurrences([props.task.id]);
  const projection = query.data ? projectGoalPractice(props.task, query.data) : null;
  return (
    <View>
      <TaskCard
        {...props}
        displayTitle={projection?.title}
        practiceLabel={projection?.label ?? undefined}
      />
      {query.isError ? (
        <InlineNotice
          title="실천 기록을 확인하지 못했어요"
          message="기존 항목은 그대로 유지했어요."
          action={
            <Button size="compact" variant="ghost" onPress={() => void query.refetch()}>
              다시 확인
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
  loadingRow: {
    alignItems: 'center',
    alignSelf: 'flex-end',
    minHeight: 20,
  },
  emptyIcon: {
    alignItems: 'center',
    borderRadius: radii.full,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  section: {
    gap: spacing[3],
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  taskList: {
    gap: spacing[1],
  },
});
