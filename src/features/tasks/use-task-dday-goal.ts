import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assertSession, getSession, isCurrentSession } from '@/services/api/auth-session';

import type { TaskResponse } from '@/types';

import { ddayQueryKeys } from '../dday/dday-query-keys';
import { taskApi } from './task-api';
import { taskQueryKeys } from './task-query-keys';

type TaskDdayGoalVariables = {
  taskId: number;
  ddayGoalId: number | null;
};

export function useTaskDdayGoal() {
  const queryClient = useQueryClient();
  const session = getSession();

  return useMutation({
    mutationFn: ({ taskId, ddayGoalId }: TaskDdayGoalVariables) => {
      assertSession(session);
      return ddayGoalId === null
        ? taskApi.disconnectDdayGoal(taskId)
        : taskApi.connectDdayGoal(taskId, ddayGoalId);
    },
    onSuccess: (updatedTask) => {
      if (!isCurrentSession(session)) return;
      queryClient.setQueryData<TaskResponse>(taskQueryKeys.detail(updatedTask.id), updatedTask);
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: ddayQueryKeys.all });
    },
  });
}
