import type { PlanGoalKey } from '@/features/goals/plan-goal-preferences';

import type { CompletedEvidenceGroup } from './completed-evidence';

/** Goal and legacy D-Day IDs are independent even when the number matches. */
export function filterEvidenceByGoal(
  groups: CompletedEvidenceGroup[],
  selected: PlanGoalKey | null,
): CompletedEvidenceGroup[] {
  if (!selected) return groups;
  return groups.filter((group) => group.key === selected);
}
