import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assertSession, getSession, isCurrentSession } from '@/services/api/auth-session';
import { ddayQueryKeys } from '@/features/dday/dday-query-keys';
import { dailyPlanQueryKeys } from '@/features/daily-plan';
import { goalJourneyQueryKeys } from '@/features/goals/goal-journey-query-keys';

import { requestTaskNotificationSync } from '@/features/notifications';
import type { RecurrenceEditScope, TaskResponse, TaskUpsertRequest } from '@/types';

import { taskApi } from './task-api';
import { taskQueryKeys } from './task-query-keys';

type UpdateTaskVariables = {
  taskId: number;
  request: TaskUpsertRequest;
  recurrenceScope?: RecurrenceEditScope;
};

export function useUpdateTask() {
  const queryClient = useQueryClient();
  const session = getSession();

  return useMutation({
    mutationFn: ({ taskId, recurrenceScope, request }: UpdateTaskVariables) => {
      assertSession(session);
      return taskApi.update(taskId, request, recurrenceScope);
    },
    onSuccess: (updatedTask) => {
      if (!isCurrentSession(session)) return;
      queryClient.setQueryData<TaskResponse>(taskQueryKeys.detail(updatedTask.id), updatedTask);
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: dailyPlanQueryKeys.all });
      requestTaskNotificationSync();
      void queryClient.invalidateQueries({ queryKey: ddayQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: goalJourneyQueryKeys.all });
    },
  });
}
