import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assertSession, getSession, isCurrentSession } from '@/services/api/auth-session';
import { ddayQueryKeys } from '@/features/dday/dday-query-keys';
import { goalOccurrenceQueryKeys } from '@/features/goals/goal-plan-query-keys';
import { goalJourneyQueryKeys } from '@/features/goals/goal-journey-query-keys';
import { getAccessToken } from '@/services/api';

import { requestTaskNotificationSync } from '@/features/notifications';
import { dailyPlanQueryKeys } from '@/features/daily-plan';
import type { LocalDateString, TaskResponse } from '@/types';
import { isLocalDateTimeString } from '@/utils';

import { taskApi } from './task-api';
import { taskQueryKeys } from './task-query-keys';

export function useCompleteTask(date: LocalDateString) {
  const queryClient = useQueryClient();
  const session = getSession();

  return useMutation({
    retry: false,
    onMutate: () => ({ ownerId: queryClient.getQueryData<{ id: number }>(['auth', 'me'])?.id }),
    mutationFn: (taskId: number) => {
      assertSession(session);
      return taskApi.complete(taskId);
    },
    onSuccess: (completedTask, _variables, context) => {
      if (!isCurrentSession(session)) return;
      if (
        !context?.ownerId ||
        queryClient.getQueryData<{ id: number }>(['auth', 'me'])?.id !== context.ownerId ||
        !getAccessToken()
      )
        return;
      queryClient.setQueryData<TaskResponse>(taskQueryKeys.detail(completedTask.id), completedTask);
      queryClient.setQueryData<TaskResponse[]>(taskQueryKeys.today(date), (tasks = []) =>
        tasks.filter((task) => task.id !== completedTask.id),
      );
      queryClient.setQueryData<TaskResponse[]>(taskQueryKeys.stale(), (tasks = []) =>
        tasks.filter((task) => task.id !== completedTask.id),
      );
      const completedDate =
        completedTask.completedAt && isLocalDateTimeString(completedTask.completedAt)
          ? completedTask.completedAt.slice(0, 10)
          : null;
      if (completedDate) {
        queryClient.setQueryData<TaskResponse[]>(
          taskQueryKeys.done(completedDate),
          (tasks = []) => [completedTask, ...tasks.filter((task) => task.id !== completedTask.id)],
        );
        if (completedDate !== date) {
          void queryClient.invalidateQueries({
            queryKey: dailyPlanQueryKeys.summary(completedDate),
          });
        }
      } else {
        void queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      }
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.checklist(completedTask.id) });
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
