import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assertSession, getSession, isCurrentSession } from '@/services/api/auth-session';

import { requestTaskNotificationSync } from '@/features/notifications';
import { dailyPlanQueryKeys } from '@/features/daily-plan';
import type {
  AuthenticatedUserResponse,
  LocalDateString,
  TaskRecommendationResponse,
  TaskResponse,
} from '@/types';
import { isLocalDateString, toApiLocalDate } from '@/utils';

import { moveTaskToDate } from './move-task-to-date';
import { taskQueryKeys } from './task-query-keys';

export function useMoveTaskToToday(date?: LocalDateString) {
  const queryClient = useQueryClient();
  const session = getSession();

  return useMutation({
    mutationFn: (taskId: number) => {
      assertSession(session);
      return moveTaskToDate(taskId, date ?? toApiLocalDate());
    },
    onMutate: () => queryClient.getQueryData<AuthenticatedUserResponse>(['auth', 'me'])?.id,
    onSuccess: (movedTask, _taskId, ownerId) => {
      if (!isCurrentSession(session)) return;
      if (queryClient.getQueryData<AuthenticatedUserResponse>(['auth', 'me'])?.id !== ownerId)
        return;
      queryClient.setQueryData<TaskResponse>(taskQueryKeys.detail(movedTask.id), movedTask);
      queryClient.setQueryData<TaskResponse[]>(taskQueryKeys.inbox(), (tasks = []) =>
        tasks.filter((task) => task.id !== movedTask.id),
      );
      queryClient.setQueryData<TaskResponse[]>(taskQueryKeys.stale(), (tasks = []) =>
        tasks.filter((task) => task.id !== movedTask.id),
      );
      const savedDate = movedTask.plannedDate;
      if (savedDate && isLocalDateString(savedDate)) {
        queryClient.setQueryData<TaskRecommendationResponse[]>(
          taskQueryKeys.todayRecommendations(savedDate),
          (recommendations = []) =>
            recommendations.filter((recommendation) => recommendation.task.id !== movedTask.id),
        );
        queryClient.setQueryData<TaskResponse[]>(taskQueryKeys.today(savedDate), (tasks = []) => [
          ...tasks.filter((task) => task.id !== movedTask.id),
          movedTask,
        ]);
      } else {
        void queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      }
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.categories() });
      void queryClient.invalidateQueries({ queryKey: dailyPlanQueryKeys.all });
      requestTaskNotificationSync();
    },
  });
}
