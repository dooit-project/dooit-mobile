import React from 'react';
import { Platform } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import TaskDetailScreen from '@/app/tasks/[taskId]';
import { AppText, Button } from '@/components/ui';
import { TaskCard } from '../task-card';
import type { GoalPlanOccurrenceResponse, TaskResponse } from '@/types';

const mockComplete = jest.fn();
const mockReopen = jest.fn();
let mockTask: TaskResponse;
let mockOccurrence: GoalPlanOccurrenceResponse | null | undefined;
let mockLookupError = false;

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ taskId: '100' }),
  useNavigation: () => ({ dispatch: jest.fn() }),
  useRouter: () => ({ canGoBack: () => false, push: jest.fn(), replace: jest.fn() }),
}));
jest.mock('expo-router/react-navigation', () => ({ usePreventRemove: () => {} }));
jest.mock('@/features/goals/use-task-goal-occurrence', () => ({
  useTaskGoalOccurrences: () => [
    {
      data: mockOccurrence,
      isPending: false,
      isError: mockLookupError,
      refetch: jest.fn(),
    },
  ],
}));
jest.mock('@/features/tasks', () => {
  const actual = jest.requireActual('@/features/tasks');
  const idle = () => ({ isPending: false, reset: jest.fn() });
  return {
    ...actual,
    useTaskDetail: () => ({ data: mockTask, isPending: false }),
    useCompleteTask: () => ({ ...idle(), mutate: mockComplete }),
    useReopenTask: () => ({ ...idle(), mutate: mockReopen }),
    useDeleteTask: idle,
    useUpdateTask: idle,
    useTaskDdayGoal: idle,
    TaskChecklistSection: () => null,
  };
});
jest.mock('@/features/tasks/task-goal-path', () => ({ TaskGoalPath: () => null }));
jest.mock('@/services/time/use-app-today', () => ({ useAppToday: () => '2026-12-13' }));
jest.mock('@/components/ui', () => ({
  ...jest.requireActual('@/components/ui'),
  useActionMenu: () => ({ trigger: null, overlay: null, dismiss: jest.fn() }),
}));
jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));
jest.mock('@/components/ui/app-icon', () => ({ AppIcon: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: jest.requireActual('react-native').View,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/theme', () => {
  const actual = jest.requireActual('@/theme');
  return { ...actual, useAppTheme: () => actual.lightTheme };
});

const storedTask = Object.freeze({
  id: 100,
  title: '영단어 30개 외우기',
  status: 'DONE',
  type: 'TODO',
  startAt: null,
  endAt: null,
  allDay: false,
  unscheduled: true,
  plannedDate: '2026-12-13',
  targetDate: '2026-12-13',
  recurrence: null,
  recurrenceRule: null,
  description: null,
} as TaskResponse);
const occurrence = Object.freeze({
  id: 1,
  linkedTaskId: 100,
  serviceDate: '2026-12-13',
  occurrenceVersion: 8,
  status: 'PRACTICED',
  snapshotPlanName: '영단어 습관',
  snapshotStandardActionText: '영단어 30개 외우기',
  snapshotMinimumActionText: '영단어 3개 읽기',
  snapshotNextAction: null,
  result: { actionVariant: 'MINIMUM' },
} as GoalPlanOccurrenceResponse);
let screen: ReactTestRenderer;
function mount(element: React.ReactElement) {
  act(() => {
    screen = create(element);
  });
}
function check() {
  const checks = screen.root.findAll((node) => node.props.accessibilityRole === 'checkbox');
  expect(checks.length).toBeGreaterThan(0);
  expect(new Set(checks.map((node) => node.props.accessibilityLabel)).size).toBe(1);
  return checks[0];
}
beforeEach(() => {
  mockTask = storedTask;
  mockOccurrence = occurrence;
  mockLookupError = false;
  jest.clearAllMocks();
});
afterEach(() => {
  act(() => screen?.unmount());
  jest.restoreAllMocks();
});

it.each([
  ['MINIMUM', occurrence, 'DONE', '영단어 3개 읽기', false],
  [
    'STANDARD',
    { ...occurrence, result: { actionVariant: 'STANDARD' } },
    'DONE',
    '영단어 30개 외우기',
    false,
  ],
  [
    'UNKNOWN',
    { ...occurrence, result: { actionVariant: 'UNKNOWN' } },
    'DONE',
    '영단어 습관',
    false,
  ],
  [
    'pending',
    { ...occurrence, status: 'PENDING', result: null },
    'TODAY',
    '영단어 30개 외우기',
    false,
  ],
  [
    'pending next action',
    {
      ...occurrence,
      status: 'PENDING',
      result: null,
      snapshotNextAction: '어제 틀린 단어부터 펼치기',
    },
    'TODAY',
    '어제 틀린 단어부터 펼치기',
    false,
  ],
  ['ordinary null', null, 'DONE', '영단어 30개 외우기', false],
  ['lookup error', undefined, 'DONE', '영단어 30개 외우기', true],
] as const)(
  'actual TaskDetail %s uses its visible heading in the completion name',
  (_kind, row, status, title, error) => {
    mockTask = { ...storedTask, status };
    mockOccurrence = row as GoalPlanOccurrenceResponse | null | undefined;
    mockLookupError = error;
    mount(<TaskDetailScreen />);
    const heading = screen.root.findAll(
      (node) => node.props.accessibilityRole === 'header' && node.props.variant === 'title',
    );
    expect(heading).toHaveLength(1);
    expect(heading[0].props.children).toBe(title);
    const control = check();
    expect(control.props.accessibilityLabel).toBe(
      `${title} ${status === 'DONE' ? '완료 취소' : '완료하기'}`,
    );
    expect(control.props.accessibilityState.checked).toBe(status === 'DONE');
    act(() => control.props.onPress());
    expect(status === 'DONE' ? mockReopen : mockComplete).toHaveBeenCalledWith(100);
    expect(status === 'DONE' ? mockComplete : mockReopen).not.toHaveBeenCalled();
    expect(storedTask.title).toBe('영단어 30개 외우기');
    expect(occurrence.snapshotStandardActionText).toBe('영단어 30개 외우기');
    expect(occurrence.snapshotMinimumActionText).toBe('영단어 3개 읽기');
  },
);

it.each(['DONE', 'TODAY'] as const)(
  'TaskCard %s exposes matching native and Web checked states with one intended action',
  (status) => {
    jest.replaceProperty(Platform, 'OS', 'web');
    mount(
      <TaskCard
        task={{ ...storedTask, status }}
        displayTitle="영단어 3개 읽기"
        onComplete={mockComplete}
        onReopen={mockReopen}
      />,
    );
    const control = check();
    expect(control.props.accessibilityState).toMatchObject({
      checked: status === 'DONE',
      disabled: false,
      busy: false,
    });
    expect(control.props['aria-checked']).toBe(status === 'DONE');
    expect(control.props.disabled).toBe(false);
    act(() => control.props.onPress());
    expect(status === 'DONE' ? mockReopen : mockComplete).toHaveBeenCalledTimes(1);
    expect(status === 'DONE' ? mockComplete : mockReopen).not.toHaveBeenCalled();
  },
);
it.each(['DONE', 'TODAY'] as const)(
  'read-only TaskCard %s retains checked state while disabling the action',
  (status) => {
    mount(<TaskCard task={{ ...storedTask, status }} />);
    const control = check();
    expect(control.props.accessibilityState).toMatchObject({
      checked: status === 'DONE',
      disabled: true,
    });
    expect(control.props['aria-checked']).toBe(status === 'DONE');
    expect(control.props.disabled).toBe(true);
    expect(control.props.onPress).toBeUndefined();
    expect(mockComplete).not.toHaveBeenCalled();
    expect(mockReopen).not.toHaveBeenCalled();
  },
);
it('explicitly disabled busy TaskCard preserves its stored DONE state and callback', () => {
  mount(<TaskCard task={storedTask} onReopen={mockReopen} completionDisabled isCompleting />);
  const control = check();
  expect(control.props.accessibilityState).toEqual({ checked: true, busy: true, disabled: true });
  expect(control.props['aria-checked']).toBe(true);
  expect(control.props.disabled).toBe(true);
  expect(control.props.onPress).toBe(mockReopen);
  expect(mockReopen).not.toHaveBeenCalled();
});

const action = storedTask.title;
const standard = {
  ...occurrence,
  snapshotMinimumActionText: null,
  result: { actionVariant: 'STANDARD' },
} as GoalPlanOccurrenceResponse;
const copy = () => screen.root.findAllByType(AppText).map((text) => text.props.children);

it('keeps a configured minimum visible when only the standard explanation is redundant', () => {
  const description = `기본: ${action}\n최소: 세 개`;
  mockTask = { ...storedTask, description, category: '목표 계획' };
  mockOccurrence = { ...standard, snapshotMinimumActionText: '세 개' };
  mount(<TaskDetailScreen />);
  expect(copy()).toContain('최소: 세 개');
  expect(copy()).not.toContain(description);
  expect(copy().filter((value) => value === action)).toHaveLength(1);
});

it.each([`기본: ${action}`, `기본: ${action}\n최소: 미설정`])(
  'shows one completed standard action and keeps the exact description accessible: %s',
  (description) => {
    mockTask = { ...storedTask, description, category: '목표 계획' };
    mockOccurrence = standard;
    mount(<TaskDetailScreen />);
    expect(copy().filter((value) => value === action)).toHaveLength(1);
    expect(copy()).not.toContain(description);
    const toggle = () =>
      screen.root.findAllByType(Button).find((node) => node.props['aria-expanded'] !== undefined)!;
    expect(toggle().props['aria-expanded']).toBe(false);
    act(() => toggle().props.onPress());
    expect(copy()).toContain(description);
    expect(toggle().props['aria-expanded']).toBe(true);
    act(() => toggle().props.onPress());
    expect(copy()).not.toContain(description);
  },
);

it.each([
  ['ordinary', null, false, `기본: ${action}`],
  ['personal note', standard, false, `기본: ${action}\n최소: 미설정\n내 메모`],
  ['failure', undefined, true, `기본: ${action}`],
  ['unknown', { ...standard, result: { actionVariant: 'UNKNOWN' } }, false, `기본: ${action}`],
  ['minimum', occurrence, false, `기본: ${action}\n최소: 영단어 3개 읽기`],
  ['next action', { ...standard, snapshotNextAction: '다음 장' }, false, `기본: ${action}`],
] as const)('retains %s text and state', (kind, row, error, description) => {
  mockTask = { ...storedTask, description, category: '목표 계획' };
  mockOccurrence = row as GoalPlanOccurrenceResponse | null | undefined;
  mockLookupError = error;
  mount(<TaskDetailScreen />);
  expect(copy()).toContain(description);
  if (kind === 'unknown') expect(copy()).toContain('실천 내용 미확인');
  if (kind === 'minimum')
    expect(copy()).toEqual(expect.arrayContaining([action, '영단어 3개 읽기']));
  if (kind === 'next action') expect(copy()).toEqual(expect.arrayContaining([action, '다음 장']));
  if (error)
    expect(
      screen.root.findAllByType(Button).some((node) => node.props.children === '다시 확인'),
    ).toBe(true);
});

const longAction = '📚'.repeat(10) + '책'.repeat(274);
it.each([
  [action, action, null, '기본: ' + action],
  [action, action, null, '기본: ' + action + '\n최소: 미설정'],
  [longAction, null, null, ('기본: ' + longAction).slice(0, 255)],
  [longAction, longAction, '한 쪽', ('기본: ' + longAction).slice(0, 255)],
  [
    '책'.repeat(245),
    null,
    '한 쪽 읽기',
    ('기본: ' + '책'.repeat(245) + '\n최소: 한 쪽 읽기').slice(0, 255),
  ],
] as const)(
  'folds only a matching generated action, with raw text accessible %#',
  (text, next, minimum, description) => {
    mockTask = { ...storedTask, title: text.slice(0, 255), description, category: '목표 계획' };
    mockOccurrence = {
      ...standard,
      snapshotStandardActionText: text,
      snapshotNextAction: next,
      snapshotMinimumActionText: minimum,
    };
    mount(<TaskDetailScreen />);
    expect(copy().filter((value) => value === text)).toHaveLength(1);
    expect(copy()).not.toContain(description);
    if (minimum) expect(copy()).toContain('최소: ' + minimum);
    const toggle = screen.root
      .findAllByType(Button)
      .find((node) => node.props['aria-expanded'] === false)!;
    act(() => toggle.props.onPress());
    expect(copy()).toContain(description);
    if (minimum) expect(copy()).toContain('최소: ' + minimum);
  },
);

it.each(['note', 'title', 'different suffix', 'wrong task'] as const)(
  'keeps a similar 255-unit %s visible',
  (kind) => {
    const description = ('기본: ' + longAction).slice(0, 254) + (kind === 'note' ? '!' : '책');
    mockTask = {
      ...storedTask,
      title: kind === 'title' ? '내 제목' : longAction.slice(0, 255),
      category: '목표 계획',
      description,
    };
    mockOccurrence = {
      ...standard,
      linkedTaskId: kind === 'wrong task' ? 101 : storedTask.id,
      snapshotStandardActionText: longAction,
      snapshotNextAction: kind === 'different suffix' ? longAction + '!' : null,
    };
    mount(<TaskDetailScreen />);
    expect(copy()).toContain(description);
    if (kind === 'different suffix') expect(copy()).toContain(longAction + '!');
  },
);
