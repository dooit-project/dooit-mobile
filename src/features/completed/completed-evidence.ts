import { getTaskPlanGoalKey } from '@/features/goals/plan-goal-navigation';
import type { PlanGoalKey } from '@/features/goals/plan-goal-preferences';
import type {
  GoalPlanOccurrenceResponse,
  GoalResponse,
  LocalDateString,
  TaskResponse,
} from '@/types';

import type { CompletedDay } from './use-completed-week';

type EvidenceKey = PlanGoalKey | 'unresolved' | null;
type CompletedRecord = { task: TaskResponse; date: LocalDateString };
export type CompletedEvidenceGroup = {
  key: EvidenceKey;
  title: string;
  records: (CompletedRecord & { occurrence?: GoalPlanOccurrenceResponse | null })[];
  activeDays: number;
};

/** The completed-day endpoint owns the date, even for a late practice. */
export function completedRecords(days: CompletedDay[]) {
  if (days.some((day) => day.isPending || day.error)) return [];
  const seen = new Set<number>();
  const records: CompletedRecord[] = [];
  for (const day of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const task of day.tasks) {
      if (task.status !== 'DONE' || seen.has(task.id)) continue;
      seen.add(task.id);
      records.push({ task, date: day.date });
    }
  }
  return records;
}

export function getCompletedEvidence(
  records: CompletedRecord[],
  lookups: ReadonlyMap<number, GoalPlanOccurrenceResponse | null>,
  goals: Pick<GoalResponse, 'id' | 'title'>[],
): CompletedEvidenceGroup[] {
  const goalTitles = new Map(goals.map((goal) => [goal.id, goal.title]));
  const groups = new Map<EvidenceKey, CompletedEvidenceGroup>();
  for (const { task, date } of records) {
    const lookup = lookups.get(task.id);
    // A successful null is the only response that rules out an occurrence.
    const occurrence = lookup && lookup.linkedTaskId !== task.id ? undefined : lookup;
    const key =
      occurrence === undefined
        ? 'unresolved'
        : getTaskPlanGoalKey(
            occurrence ? { ddayGoalId: task.ddayGoalId, linkedGoalId: occurrence.goalId } : task,
          );
    const title =
      key === null
        ? '일상의 기록'
        : key === 'unresolved'
          ? '목표 연결 미확인'
          : key.startsWith('goal:')
            ? goalTitles.get(Number(key.slice(5)))
            : task.ddayGoalTitle;
    const group = groups.get(key) ?? {
      key,
      title: title?.trim() || '연결된 목표',
      records: [],
      activeDays: 0,
    };
    if (key?.startsWith('goal:') && occurrence?.snapshotGoalTitle?.trim()) {
      group.title = occurrence.snapshotGoalTitle.trim();
    }
    if (group.records.at(-1)?.date !== date) group.activeDays++;
    group.records.push({ task, date, occurrence });
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => Number(a.key === null) - Number(b.key === null));
}
