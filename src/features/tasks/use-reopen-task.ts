import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assertSession, getSession, isCurrentSession } from '@/services/api/auth-session';
import { ddayQueryKeys } from '@/features/dday/dday-query-keys';
import { goalOccurrenceQueryKeys } from '@/features/goals/goal-plan-query-keys';
import { goalJourneyQueryKeys } from '@/features/goals/goal-journey-query-keys';
import { getAccessToken } from '@/services/api';

import { requestTaskNotificationSync } from '@/features/notifications';
import { dailyPlanQueryKeys } from '@/features/daily-plan';
import type { LocalDateString, TaskResponse } from '@/types';

import { taskApi } from './task-api';
import { taskQueryKeys } from './task-query-keys';

export function useReopenTask(date: LocalDateString) {
  const queryClient = useQueryClient();
  const session = getSession();

  return useMutation({
    retry: false,
    onMutate: () => ({ ownerId: queryClient.getQueryData<{ id: number }>(['auth', 'me'])?.id }),
    mutationFn: (taskId: number) => {
      assertSession(session);
      return taskApi.reopenToday(taskId, date);
    },
    onSuccess: (reopenedTask, _variables, context) => {
      if (!isCurrentSession(session)) return;
      if (
        !context?.ownerId ||
        queryClient.getQueryData<{ id: number }>(['auth', 'me'])?.id !== context.ownerId ||
        !getAccessToken()
      )
        return;
      queryClient.setQueryData(taskQueryKeys.detail(reopenedTask.id), reopenedTask);
      queryClient.setQueryData<TaskResponse[]>(taskQueryKeys.done(date), (tasks = []) =>
        tasks.filter((task) => task.id !== reopenedTask.id),
      );
      queryClient.setQueryData<TaskResponse[]>(taskQueryKeys.today(date), (tasks = []) => [
        ...tasks.filter((task) => task.id !== reopenedTask.id),
        reopenedTask,
      ]);
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: dailyPlanQueryKeys.summary(date) });
      requestTaskNotificationSync();
      void queryClient.invalidateQueries({ queryKey: ddayQueryKeys.all });
    },
    onSettled: async (_data, _error, _taskId, context) => {
      if (!isCurrentSession(session)) return;
      if (
        !context?.ownerId ||
        queryClient.getQueryData<{ id: number }>(['auth', 'me'])?.id !== context.ownerId ||
        !getAccessToken()
      )
        return;
      await queryClient.invalidateQueries({ queryKey: goalOccurrenceQueryKeys.all });
      if (
        queryClient.getQueryData<{ id: number }>(['auth', 'me'])?.id !== context.ownerId ||
        !getAccessToken()
      )
        return;
      await queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: goalJourneyQueryKeys.all });
    },
  });
}
