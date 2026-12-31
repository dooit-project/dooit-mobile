import { filterEvidenceByGoal } from '../filter-evidence-by-goal';
import type { CompletedEvidenceGroup } from '../completed-evidence';

const groups: CompletedEvidenceGroup[] = [
  { key: 'goal:3', title: '새 목표', records: [], activeDays: 0 },
  { key: 'dday:3', title: '기존 목표', records: [], activeDays: 0 },
  { key: null, title: '일상', records: [], activeDays: 0 },
  { key: 'unresolved', title: '목표 연결 미확인', records: [], activeDays: 0 },
];

test('동일한 숫자 ID라도 목표 종류별 기록만 선택한다', () => {
  expect(filterEvidenceByGoal(groups, 'goal:3')).toEqual([groups[0]]);
  expect(filterEvidenceByGoal(groups, 'dday:3')).toEqual([groups[1]]);
  expect(filterEvidenceByGoal(groups, 'goal:9')).toEqual([]);
  expect(filterEvidenceByGoal(groups, null)).toEqual(groups);
});
