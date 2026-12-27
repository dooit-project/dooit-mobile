import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { GoalPlanOccurrenceResponse, TaskResponse } from '@/types';
import { TodayItemRow } from '../today-overview';
import { goalChoiceScope, projectGoalPractice } from '@/features/goals/goal-practice-projection';
import { createTodayGoalPracticeChange } from '../today-goal-practice';

const mockSave = jest.fn();
jest.mock('@/features/goals/use-goal-occurrences', () => ({
  useChangeGoalOccurrence: () => ({ mutateAsync: mockSave, isPending: false }),
}));
jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));
jest.mock('@/components/ui/app-icon', () => ({ AppIcon: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/theme', () => {
  const actual = jest.requireActual('@/theme');
  return { ...actual, useAppTheme: () => actual.lightTheme };
});
const task = {
  id: 10,
  title: 'planned truncated',
  status: 'TODO',
  type: 'TODO',
} as unknown as TaskResponse;
const occurrence = {
  id: 1,
  occurrenceVersion: 7,
  serviceDate: '2026-12-01',
  status: 'PENDING',
  snapshotStandardActionText: 'S'.repeat(500),
  snapshotMinimumActionText: 'M'.repeat(500),
  snapshotNextAction: null,
  snapshotPlanName: 'plan',
} as GoalPlanOccurrenceResponse;
let screen: ReactTestRenderer;
const generic = jest.fn();
function mount(row: GoalPlanOccurrenceResponse) {
  act(() => {
    screen = create(
      <TodayItemRow
        task={task}
        occurrence={row}
        doneColor="#78947B"
        completionDisabled={false}
        isCompleting={false}
        onComplete={generic}
        onOpen={() => {}}
        onRefresh={async () => {}}
      />,
    );
  });
}
function control(role: string) {
  return screen.root
    .findAll((n) => typeof n.props.onPress === 'function')
    .find((n) => n.props.accessibilityRole === role)!;
}
function choose() {
  const n = screen.root
    .findAll((n) => typeof n.props.onPress === 'function')
    .find((n) => n.props.accessibilityLabel === '작은 행동 선택')!;
  act(() => n.props.onPress());
}
beforeEach(() => {
  jest.clearAllMocks();
  mockSave.mockResolvedValue({});
});
afterEach(() => act(() => screen?.unmount()));
it.each([false, true])('default check routes N=%s without inferring amount', async (next) => {
  mount({ ...occurrence, snapshotNextAction: next ? 'N' : null });
  await act(async () => {
    await control('checkbox').props.onPress();
  });
  if (next) {
    expect(generic).toHaveBeenCalledTimes(1);
    expect(mockSave).not.toHaveBeenCalled();
  } else
    expect(mockSave).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'result',
        occurrence: { id: 1, occurrenceVersion: 7 },
        request: expect.objectContaining({
          actionVariant: 'STANDARD',
          nextActionPatchKind: 'KEEP',
        }),
      }),
    );
});
it.each([null, 'N'])(
  'M choice is request-free then saves exact MINIMUM with N=%s',
  async (next) => {
    mount({ ...occurrence, snapshotNextAction: next });
    choose();
    expect(mockSave).not.toHaveBeenCalled();
    expect(generic).not.toHaveBeenCalled();
    expect(control('checkbox').props.accessibilityState.checked).toBe(false);
    await act(async () => {
      await control('checkbox').props.onPress();
    });
    expect(mockSave).toHaveBeenCalledWith(
      expect.objectContaining({
        request: expect.objectContaining({ actionVariant: 'MINIMUM', nextActionPatchKind: 'KEEP' }),
      }),
    );
  },
);
it('no M means no auxiliary slot', () => {
  mount({ ...occurrence, snapshotMinimumActionText: null });
  expect(
    screen.root
      .findAll((n) => typeof n.props.onPress === 'function')
      .some((n) => n.props.accessibilityLabel === '작은 행동 선택'),
  ).toBe(false);
});
it('blocks synchronous double tap and requires confirmation after uncertain failure', async () => {
  let reject!: (e: Error) => void;
  mockSave.mockImplementationOnce(
    () =>
      new Promise((_, r) => {
        reject = r;
      }),
  );
  mount(occurrence);
  const press = control('checkbox').props.onPress;
  act(() => {
    press();
    press();
  });
  expect(mockSave).toHaveBeenCalledTimes(1);
  await act(async () => {
    reject(new Error('timeout'));
  });
  expect(control('checkbox').props.disabled).toBe(true);
  expect(mockSave).toHaveBeenCalledTimes(1);
});
it.each(['PRACTICED', 'RESTED'] as const)('undo %s uses one dedicated route', async (status) => {
  mount({ ...occurrence, status, result: { actionVariant: 'UNKNOWN' } as never });
  await act(async () => {
    await control('checkbox').props.onPress();
  });
  expect(mockSave).toHaveBeenCalledTimes(1);
  expect(mockSave).toHaveBeenCalledWith(
    expect.objectContaining({ type: status === 'RESTED' ? 'cancel-rest' : 'cancel-result' }),
  );
  expect(generic).not.toHaveBeenCalled();
});
it('projection keeps full snapshot and conservative UNKNOWN with separate planned text', () => {
  const row = {
    ...occurrence,
    status: 'PRACTICED',
    snapshotNextAction: 'N'.repeat(300),
    result: { actionVariant: 'MINIMUM' },
  } as GoalPlanOccurrenceResponse;
  expect(projectGoalPractice(task, row)).toMatchObject({
    actual: 'M'.repeat(500),
    planned: 'N'.repeat(300),
    title: 'M'.repeat(500),
  });
  expect(
    projectGoalPractice(task, { ...row, result: { actionVariant: 'UNKNOWN' } as never }),
  ).toMatchObject({ actual: null, unknown: true, title: 'plan', label: '실천 내용 미확인' });
});

it('rejects MINIMUM without a stored minimum', () => {
  expect(() =>
    createTodayGoalPracticeChange(
      { ...occurrence, snapshotMinimumActionText: null },
      'MINIMUM',
      new Date(),
    ),
  ).toThrow();
});
it.each(['owner', 'date', 'version'] as const)(
  'scope change %s synchronously drops local M',
  (field) => {
    const props = {
      task,
      occurrence,
      doneColor: '#78947B',
      completionDisabled: false,
      isCompleting: false,
      onComplete: generic,
      onOpen: () => {},
      onRefresh: async () => {},
    };
    act(() => {
      screen = create(<TodayItemRow key={goalChoiceScope('owner1', occurrence)} {...props} />);
    });
    choose();
    const row = {
      ...occurrence,
      ...(field === 'date'
        ? { serviceDate: '2026-12-02' as const }
        : field === 'version'
          ? { occurrenceVersion: 8 }
          : {}),
    };
    act(() => {
      screen.update(
        <TodayItemRow
          key={goalChoiceScope(field === 'owner' ? 'owner2' : 'owner1', row)}
          {...props}
          occurrence={row}
        />,
      );
    });
    expect(control('checkbox').props.accessibilityLabel).toContain('S'.repeat(500));
    expect(mockSave).not.toHaveBeenCalled();
  },
);
it('409 discards local minimum and never rebases or automatically resubmits', async () => {
  mockSave.mockRejectedValueOnce(Object.assign(new Error('conflict'), { status: 409 }));
  mount(occurrence);
  choose();
  await act(async () => {
    control('checkbox').props.onPress();
  });
  expect(mockSave).toHaveBeenCalledTimes(1);
  expect(control('checkbox').props.disabled).toBe(true);
  expect(control('checkbox').props.accessibilityLabel).toContain('S'.repeat(500));
});
