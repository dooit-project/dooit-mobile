import type {
  GoalPlanOccurrenceResponse,
  GoalPlanResponse,
  LocalDateString,
  TaskResponse,
} from '@/types';

import { goalPlanDays } from '@/features/goals/goal-plan-form-values';

/** Only versions of the same stored occurrence can be ordered. Missing/error is not null. */
export function reconcileTodayGoalOccurrence(
  date: LocalDateString,
  taskId: number,
  dated: GoalPlanOccurrenceResponse[],
  lookup: GoalPlanOccurrenceResponse | null | undefined,
) {
  const rows = dated.filter((row) => row.linkedTaskId === taskId && row.serviceDate === date);
  if (lookup && (lookup.linkedTaskId !== taskId || lookup.serviceDate !== date))
    return { occurrence: undefined, conflict: true };
  if (lookup === null && rows.length > 0) return { occurrence: undefined, conflict: true };
  if (lookup) rows.push(lookup);
  let occurrence: GoalPlanOccurrenceResponse | undefined;
  const versions = new Map<number, GoalPlanOccurrenceResponse>();
  for (const row of rows) {
    if (occurrence && occurrence.id !== row.id) return { occurrence: undefined, conflict: true };
    const sameVersion = versions.get(row.occurrenceVersion);
    if (sameVersion) {
      // The API object and its flat result may arrive with different property ordering.
      const keys = [
        ...new Set([
          ...Object.keys(row),
          ...Object.keys(row.result ?? {}),
          ...Object.keys(sameVersion),
          ...Object.keys(sameVersion.result ?? {}),
        ]),
      ].sort();
      if (JSON.stringify(sameVersion, keys) !== JSON.stringify(row, keys))
        return { occurrence: undefined, conflict: true };
    }
    versions.set(row.occurrenceVersion, row);
    if (!occurrence || row.occurrenceVersion > occurrence.occurrenceVersion) occurrence = row;
  }
  return { occurrence, conflict: false };
}

/** Current plan schedules are safe to show only when they match the occurrence snapshot. */
export function todayGoalMetadata(
  task: TaskResponse,
  occurrence: GoalPlanOccurrenceResponse | undefined,
  plans: GoalPlanResponse[] | undefined,
): string | undefined {
  if (!occurrence || task.status === 'DONE') return undefined;
  const plan = plans?.find(
    (row) => row.id === occurrence.planId && row.currentVersion === occurrence.planVersion,
  );
  const days = plan?.schedule.days;
  const recurrence =
    days?.length === 7
      ? '매일'
      : goalPlanDays
          .filter((day) => days?.includes(day.value))
          .map((day) => day.label)
          .join(' · ');
  return [recurrence, occurrence.snapshotTriggerText].filter(Boolean).join(' · ') || undefined;
}

/** Undefined is an unavailable occurrence query, never proof that no plans are due. */
export function separateTodayGoalItems<T extends Pick<TaskResponse, 'id'>>(
  date: LocalDateString,
  tasks: T[],
  occurrences: GoalPlanOccurrenceResponse[] | undefined,
) {
  if (occurrences === undefined) return { ready: false as const, tasks, occurrences: undefined };
  const unique = new Map<number, GoalPlanOccurrenceResponse>();
  for (const row of occurrences) {
    if (row.serviceDate !== date) continue;
    const previous = unique.get(row.id);
    if (!previous || row.occurrenceVersion > previous.occurrenceVersion) unique.set(row.id, row);
  }
  const rows = [...unique.values()];
  const linkedIds = new Set(
    rows.flatMap((row) => (row.linkedTaskId === null ? [] : [row.linkedTaskId])),
  );
  return {
    ready: true as const,
    tasks: tasks.filter((task) => !linkedIds.has(task.id)),
    // Keep practiced/rested rows available for undo. Do not count them as pending work.
    occurrences: rows,
  };
}

/** Restore Goal context without replacing the linked Task's actionable title. */
export function annotateTodayGoalTasks(
  date: LocalDateString,
  tasks: TaskResponse[],
  occurrences: GoalPlanOccurrenceResponse[] | undefined,
): TaskResponse[] {
  if (!occurrences) return tasks;
  const byTask = new Map<number, GoalPlanOccurrenceResponse>();
  for (const occurrence of occurrences) {
    if (occurrence.serviceDate !== date || occurrence.linkedTaskId === null) continue;
    const previous = byTask.get(occurrence.linkedTaskId);
    if (!previous || previous.occurrenceVersion < occurrence.occurrenceVersion)
      byTask.set(occurrence.linkedTaskId, occurrence);
  }
  return tasks.map((task) => {
    const occurrence = byTask.get(task.id);
    if (!occurrence) return task;
    return {
      ...task,
      status:
        occurrence.status === 'PENDING'
          ? ('TODAY' as const)
          : occurrence.status === 'PRACTICED' || occurrence.status === 'RESTED'
            ? ('DONE' as const)
            : task.status,
      linkedGoalId: occurrence.goalId,
      description: occurrence.snapshotTriggerText,
    };
  });
}
