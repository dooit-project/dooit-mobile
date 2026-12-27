import type { GoalPlanOccurrenceResponse, TaskResponse } from '@/types';
import { completedRecords, getCompletedEvidence } from '../completed-evidence';

const task = (id: number, extra: Partial<TaskResponse> = {}) =>
  ({ id, title: '같은 제목', status: 'DONE', plannedDate: '2026-10-01', ...extra }) as TaskResponse;
const day = (date: string, ...tasks: TaskResponse[]) => ({
  date,
  tasks,
  isPending: false,
  error: null,
});
const snapshot = (linkedTaskId: number, goalId: number | null = 7) =>
  ({
    id: 22,
    linkedTaskId,
    goalId,
    serviceDate: '2026-12-21',
    snapshotGoalTitle: '매일 책 읽기',
    status: 'PRACTICED',
    snapshotStandardActionText: '책 10쪽 읽기',
    result: { actionVariant: 'STANDARD' },
  }) as GoalPlanOccurrenceResponse;
const direct = task(3, { linkedGoalId: 7 });
const old = task(2, { ddayGoalId: 7, ddayGoalTitle: 'D-Day' });
const goals = [{ id: 7, title: '보관 목표', status: 'ARCHIVED' as const }];
it('joins repeat snapshots and direct links by namespace, preserving actual dates, duplicates and distinct days', () => {
  const days = [
    day('2026-12-26', direct, old, task(9), task(10, { status: 'TODAY' })),
    day('2026-12-25', task(1, { linkedGoalId: 11 }), task(1), task(4, { linkedGoalId: 7 })),
  ];
  const lookups = new Map([
    [1, snapshot(1)],
    [2, null],
    [3, null],
    [4, null],
    [9, null],
  ]);
  const groups = getCompletedEvidence(completedRecords(days), lookups, goals);
  expect(groups.map((g) => [g.key, g.title, g.activeDays])).toEqual([
    ['goal:7', '매일 책 읽기', 2],
    ['dday:7', 'D-Day', 1],
    [null, '일상의 기록', 1],
  ]);
  expect(groups[0].records.map((r) => [r.task.id, r.date])).toEqual([
    [1, '2026-12-25'],
    [4, '2026-12-25'],
    [3, '2026-12-26'],
  ]);
});
it('keeps archived and missing goals separate from unresolved lookups and genuinely unlinked tasks', () => {
  const days = [
    day(
      '2026-12-26',
      direct,
      task(4, { linkedGoalId: 8 }),
      task(5),
      task(6),
      task(7, { linkedGoalId: 7 }),
    ),
  ];
  const lookups = new Map([
    [3, null],
    [4, null],
    [6, snapshot(66)],
    [7, snapshot(7, null)],
  ]);
  const groups = getCompletedEvidence(completedRecords(days), lookups, goals);
  expect(groups.map((g) => [g.key, g.title, g.records.map((r) => r.task.id)])).toEqual([
    ['goal:7', '보관 목표', [3]],
    ['goal:8', '연결된 목표', [4]],
    ['unresolved', '목표 연결 미확인', [5, 6]],
    [null, '일상의 기록', [7]],
  ]);
});
it('does not aggregate a partial week while a day loads or fails', () => {
  for (const incomplete of [{ isPending: true }, { error: new Error('실패') }]) {
    expect(completedRecords([{ ...day('2026-12-26', direct), ...incomplete }])).toEqual([]);
  }
});
