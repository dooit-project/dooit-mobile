import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assertSession, getSession, isCurrentSession } from '@/services/api/auth-session';
import { ddayQueryKeys } from '@/features/dday/dday-query-keys';
import { goalJourneyQueryKeys } from '@/features/goals/goal-journey-query-keys';

import { requestTaskNotificationSync } from '@/features/notifications';
import { dailyPlanQueryKeys } from '@/features/daily-plan';
import type { RecurrenceEditScope, TaskResponse } from '@/types';

import { taskApi } from './task-api';
import { taskQueryKeys } from './task-query-keys';

type DeleteTaskVariables = {
  taskId: number;
  recurrenceScope?: RecurrenceEditScope;
};

export function useDeleteTask() {
  const queryClient = useQueryClient();
  const session = getSession();

  return useMutation({
    mutationFn: ({ taskId, recurrenceScope }: DeleteTaskVariables) => {
      assertSession(session);
      return taskApi.delete(taskId, recurrenceScope);
    },
    onSuccess: (_result, { taskId }) => {
      if (!isCurrentSession(session)) return;
      queryClient.removeQueries({ queryKey: taskQueryKeys.detail(taskId) });
      queryClient.setQueryData<TaskResponse[]>(taskQueryKeys.inbox(), (tasks) =>
        tasks?.filter((task) => task.id !== taskId),
      );
      queryClient.setQueryData<TaskResponse[]>(taskQueryKeys.stale(), (tasks = []) =>
        tasks.filter((task) => task.id !== taskId),
      );
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: dailyPlanQueryKeys.all });
      requestTaskNotificationSync();
      void queryClient.invalidateQueries({ queryKey: ddayQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: goalJourneyQueryKeys.all });
    },
  });
}
