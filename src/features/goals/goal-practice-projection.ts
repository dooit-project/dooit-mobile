import type { GoalPlanOccurrenceResponse, TaskResponse } from '@/types';

/** Stored snapshots are the only evidence of performed amount. Titles are planned text. */
export function projectGoalPractice(
  task: TaskResponse,
  occurrence?: GoalPlanOccurrenceResponse | null,
) {
  const planned = occurrence
    ? (occurrence.snapshotNextAction ?? occurrence.snapshotStandardActionText)
    : task.title;
  const variant = occurrence?.status === 'PRACTICED' ? occurrence.result?.actionVariant : null;
  const actual =
    variant === 'STANDARD'
      ? occurrence!.snapshotStandardActionText
      : variant === 'MINIMUM'
        ? occurrence!.snapshotMinimumActionText
        : null;
  const unknown = occurrence?.status === 'PRACTICED' && !actual;
  return {
    planned,
    actual,
    unknown,
    title: actual ?? (unknown ? occurrence!.snapshotPlanName : planned),
    label: unknown
      ? '실천 내용 미확인'
      : actual
        ? variant === 'MINIMUM'
          ? '작은 행동'
          : '평소 행동'
        : occurrence?.snapshotNextAction
          ? '다음 행동'
          : null,
  };
}

export function goalChoiceScope(owner: string | null, occurrence: GoalPlanOccurrenceResponse) {
  return JSON.stringify([
    owner,
    occurrence.serviceDate,
    occurrence.id,
    occurrence.occurrenceVersion,
  ]);
}
