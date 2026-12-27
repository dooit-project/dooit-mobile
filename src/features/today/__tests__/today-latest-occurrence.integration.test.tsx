import React, { useEffect } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { darkTheme } from '@/theme';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TodayItemRow, TodayOverview } from '../today-overview';
import { useTodayOverview } from '../use-today-overview';
import {
  useChangeGoalOccurrence,
  useTodayGoalOccurrences,
} from '@/features/goals/use-goal-occurrences';
import { useTaskGoalOccurrences } from '@/features/goals/use-task-goal-occurrence';
import { goalOccurrenceApi } from '@/features/goals/goal-occurrence-api';
import { goalOccurrenceQueryKeys } from '@/features/goals/goal-plan-query-keys';
import { taskQueryKeys } from '@/features/tasks/task-query-keys';
import type { GoalPlanOccurrenceResponse, LocalDateString, TaskResponse } from '@/types';

let mockOwner = 1;
let mockDark = false;
const mockComplete = jest.fn();
jest.mock('@/features/auth', () => ({
  useAuthState: () => ({ status: 'guest', user: { id: mockOwner } }),
}));
jest.mock('@/services/api', () => ({
  ...jest.requireActual('@/services/api'),
  getAccessToken: () => 'controlled-auth-boundary',
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useFocusEffect: () => {},
}));
jest.mock('@/features/goals/use-goals', () => ({ useGoals: () => ({ data: [] }) }));
jest.mock('@/features/goals/goal-plan-api', () => ({ goalPlanApi: { list: async () => [] } }));
jest.mock('@/features/goals/plan-goal-preferences', () => ({
  readPlanGoalPreferences: async () => ({ colors: {} }),
}));
jest.mock('@/features/dday', () => ({
  useDdayGoalColors: () => ({}),
  getDdayGoalFallbackColor: () => '#78947B',
}));
jest.mock('@/features/tasks', () => ({
  getRecurrenceLabel: () => null,
  useCompleteTask: () => ({ mutateAsync: mockComplete }),
  useReopenTask: () => ({ mutateAsync: jest.fn() }),
}));
jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));
jest.mock('@/components/ui/app-icon', () => ({ AppIcon: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/theme', () => {
  const actual = jest.requireActual('@/theme');
  return { ...actual, useAppTheme: () => (mockDark ? actual.darkTheme : actual.lightTheme) };
});

const date: LocalDateString = '2026-12-13';
const nextDate: LocalDateString = '2026-12-14';
const task = {
  id: 10,
  title: 'stored Task title',
  type: 'TODO',
  status: 'DONE',
  ddayGoalId: null,
} as TaskResponse;
const standard = {
  id: 1,
  goalId: 1,
  planId: 1,
  planVersion: 1,
  goalVersion: 1,
  linkedTaskId: 10,
  serviceDate: date,
  timeZone: 'Asia/Seoul',
  occurrenceVersion: 7,
  status: 'PRACTICED',
  snapshotGoalTitle: '토익 900점 받기',
  snapshotPlanName: 'plan',
  snapshotStandardActionText: '영단어 30개 외우기',
  snapshotMinimumActionText: '영단어 3개 읽기',
  snapshotNextAction: null,
  snapshotTriggerText: '아침 식사 후',
  result: { actionVariant: 'STANDARD' },
} as GoalPlanOccurrenceResponse;
const minimum = {
  ...standard,
  occurrenceVersion: 8,
  result: { actionVariant: 'MINIMUM' },
} as GoalPlanOccurrenceResponse;
const pending = {
  ...standard,
  occurrenceVersion: 8,
  status: 'PENDING',
  result: null,
} as GoalPlanOccurrenceResponse;
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
let screen: ReactTestRenderer;
let client: QueryClient;
function tree(child: React.ReactNode) {
  return <QueryClientProvider client={client}>{child}</QueryClientProvider>;
}
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}
async function mount(child: React.ReactNode) {
  await act(async () => {
    screen = create(tree(child));
  });
  await settle();
}
function overview(rows = [standard], tasks = [task], day = date) {
  return (
    <TodayOverview
      date={day}
      overview={
        {
          goalOccurrences: rows,
          todayTasks: [],
          doneTasks: tasks,
          refetch: async () => [],
          isPending: false,
          error: null,
        } as unknown as ReturnType<typeof useTodayOverview>
      }
    />
  );
}
function checkbox() {
  return screen.root
    .findAll((n) => typeof n.props.onPress === 'function')
    .find((n) => n.props.accessibilityRole === 'checkbox')!;
}
function choice() {
  return screen.root
    .findAll((n) => typeof n.props.onPress === 'function')
    .find((n) => n.props.accessibilityLabel === '작은 행동 선택')!;
}
let mutation: ReturnType<typeof useChangeGoalOccurrence>;
function MutationHarness() {
  const current = useChangeGoalOccurrence();
  useEffect(() => {
    mutation = current;
  }, [current]);
  return null;
}
let lookup: ReturnType<typeof useTaskGoalOccurrences>;
let listed: ReturnType<typeof useTodayGoalOccurrences>;
function QueryHarness({ day = date }: { day?: LocalDateString }) {
  const currentLookup = useTaskGoalOccurrences([10, 10]);
  const currentList = useTodayGoalOccurrences(day);
  useEffect(() => {
    lookup = currentLookup;
    listed = currentList;
  }, [currentLookup, currentList]);
  return null;
}
beforeEach(() => {
  mockDark = false;
  mockOwner = 1;
  client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(['auth', 'me'], { id: 1 });
  jest.spyOn(goalOccurrenceApi, 'forTask').mockResolvedValue(minimum);
  jest.spyOn(goalOccurrenceApi, 'list').mockResolvedValue([minimum]);
  jest.spyOn(goalOccurrenceApi, 'saveResult').mockResolvedValue(minimum.result!);
  jest.spyOn(goalOccurrenceApi, 'cancelResult').mockResolvedValue(null);
});
afterEach(() => {
  act(() => screen?.unmount());
  client.clear();
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

it('reads date-listed Task once and renders newer lookup MINIMUM through the real hook', async () => {
  await mount(overview([standard], [task, task]));
  expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(1);
  expect(screen.root.findByType(TodayItemRow).props.occurrence).toEqual(minimum);
  expect(checkbox().props.accessibilityLabel).toContain('영단어 3개 읽기');
  await act(async () => {
    screen.update(tree(overview()));
  });
  await settle();
  expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(1);
});
it('keeps date v9 over lookup v8 and treats latest pending undo as unchecked despite stale DONE', async () => {
  const latest = { ...standard, occurrenceVersion: 9 };
  await mount(overview([latest]));
  expect(screen.root.findByType(TodayItemRow).props.occurrence).toEqual(latest);
  await act(async () => {
    client.setQueriesData({ queryKey: [...goalOccurrenceQueryKeys.all, 'task'] }, pending);
    screen.update(tree(overview()));
  });
  await settle();
  expect(checkbox().props.accessibilityState.checked).toBe(false);
  expect(checkbox().props.accessibilityLabel).toContain('영단어 30개 외우기');
  expect(checkbox().props.disabled).toBe(true);
  expect(mockComplete).not.toHaveBeenCalled();
});
it('rejects a changed owner during awaited cancelQueries before any API execution', async () => {
  const barrier = deferred<void>();
  const cancel = client.cancelQueries.bind(client);
  jest.spyOn(client, 'cancelQueries').mockImplementation(async (filters) => {
    await cancel(filters);
    await barrier.promise;
  });
  await mount(<MutationHarness />);
  let result!: Promise<unknown>;
  act(() => {
    result = mutation
      .mutateAsync({ type: 'cancel-result', occurrence: standard })
      .catch((e: Error) => e);
  });
  mockOwner = 2;
  client.setQueryData(['auth', 'me'], { id: 2 });
  await act(async () => {
    barrier.resolve();
    await result;
  });
  expect(goalOccurrenceApi.cancelResult).not.toHaveBeenCalled();
  expect(await result).toBeInstanceOf(Error);
});

it.each([
  ['same-version contradiction', { ...standard, result: minimum.result }],
  ['different occurrence', { ...minimum, id: 2 }],
  ['different service date', { ...minimum, serviceDate: nextDate }],
  ['stored null contradicts date list', null],
] as const)('blocks %s instead of silently merging it', async (_name, row) => {
  jest
    .mocked(goalOccurrenceApi.forTask)
    .mockResolvedValue(row as GoalPlanOccurrenceResponse | null);
  await mount(overview());
  expect(checkbox().props.disabled).toBe(true);
  await act(async () => {
    checkbox().props.onPress();
  });
  expect(goalOccurrenceApi.cancelResult).not.toHaveBeenCalled();
  expect(mockComplete).not.toHaveBeenCalled();
});
it('distinguishes loading, failure and ordinary null using the real query', async () => {
  const response = deferred<GoalPlanOccurrenceResponse | null>();
  jest.mocked(goalOccurrenceApi.forTask).mockReturnValue(response.promise);
  await mount(overview([], [{ ...task, status: 'TODAY' }]));
  expect(checkbox().props.accessibilityState.busy).toBe(true);
  expect(checkbox().props.disabled).toBe(true);
  await act(async () => {
    response.reject(new Error('lookup unavailable'));
  });
  await settle();
  expect(checkbox().props.accessibilityState.busy).toBe(false);
  expect(checkbox().props.disabled).toBe(true);
  jest.mocked(goalOccurrenceApi.forTask).mockResolvedValue(null);
  await act(async () => {
    await client.refetchQueries({ queryKey: [...goalOccurrenceQueryKeys.all, 'task'] });
  });
  await settle();
  expect(checkbox().props.disabled).toBe(false);
  expect(checkbox().props.accessibilityLabel).toContain(task.title);
});
it('drops a local choice on a newly observed version without submitting or rebasing', async () => {
  jest.mocked(goalOccurrenceApi.forTask).mockResolvedValue(pending);
  await mount(overview([pending], [{ ...task, status: 'TODAY' }]));
  act(() => choice().props.onPress());
  expect(checkbox().props.accessibilityLabel).toContain('영단어 3개 읽기');
  await act(async () => {
    client.setQueriesData(
      { queryKey: [...goalOccurrenceQueryKeys.all, 'task'] },
      { ...pending, occurrenceVersion: 9 },
    );
  });
  await settle();
  expect(checkbox().props.accessibilityLabel).toContain('영단어 30개 외우기');
  expect(goalOccurrenceApi.saveResult).not.toHaveBeenCalled();
});
it.each(['success', 'failure'] as const)(
  'late mutation %s after A to B does not refresh or write B caches',
  async (outcome) => {
    const response = deferred<null>();
    jest.mocked(goalOccurrenceApi.cancelResult).mockReturnValue(response.promise);
    const oldKey = [...goalOccurrenceQueryKeys.all, 'task', 'mock', undefined, 1, 10];
    const newKey = [...goalOccurrenceQueryKeys.all, 'task', 'mock', undefined, 2, 10];
    client.setQueryData(oldKey, standard);
    client.setQueryData(newKey, pending);
    await mount(<MutationHarness />);
    let result!: Promise<unknown>;
    act(() => {
      result = mutation
        .mutateAsync({ type: 'cancel-result', occurrence: standard })
        .catch((e: Error) => e);
    });
    await settle();
    expect(goalOccurrenceApi.cancelResult).toHaveBeenCalledTimes(1);
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    mockOwner = 2;
    client.setQueryData(['auth', 'me'], { id: 2 });
    await act(async () => {
      screen.update(tree(<MutationHarness />));
      if (outcome === 'success') response.resolve(null);
      else response.reject(new Error('lost response'));
      await result;
    });
    expect(invalidate).not.toHaveBeenCalled();
    expect(client.getQueryData(oldKey)).toEqual(standard);
    expect(client.getQueryData(newKey)).toEqual(pending);
    expect(goalOccurrenceApi.cancelResult).toHaveBeenCalledTimes(1);
  },
);
it.each(['success', 'failure'] as const)(
  'late query %s cannot contaminate a new owner/date and preserves prior stored cache',
  async (outcome) => {
    const response = deferred<GoalPlanOccurrenceResponse | null>();
    const listResponse = deferred<GoalPlanOccurrenceResponse[]>();
    jest
      .mocked(goalOccurrenceApi.forTask)
      .mockReturnValueOnce(response.promise)
      .mockResolvedValue(pending);
    jest
      .mocked(goalOccurrenceApi.list)
      .mockReturnValueOnce(listResponse.promise)
      .mockResolvedValue([{ ...pending, serviceDate: nextDate }]);
    const preservedKey = [...goalOccurrenceQueryKeys.all, 'task', 'mock', undefined, 1, 99];
    client.setQueryData(preservedKey, standard);
    await mount(<QueryHarness />);
    expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(1);
    mockOwner = 2;
    client.setQueryData(['auth', 'me'], { id: 2 });
    await act(async () => {
      screen.update(tree(<QueryHarness day={nextDate} />));
    });
    await settle();
    expect(lookup[0].data).toEqual(pending);
    expect(listed.data?.[0].serviceDate).toBe(nextDate);
    await act(async () => {
      if (outcome === 'success') response.resolve(minimum);
      else response.reject(new Error('late failure'));
      listResponse.resolve([minimum]);
    });
    await settle();
    expect(lookup[0].data).toEqual(pending);
    expect(listed.data?.[0].serviceDate).toBe(nextDate);
    expect(client.getQueryData(preservedKey)).toEqual(standard);
    expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(2);
    expect(goalOccurrenceApi.list).toHaveBeenCalledTimes(2);
  },
);
it('changes actual Today owner/date scopes without restoring a previous local selection', async () => {
  jest.mocked(goalOccurrenceApi.forTask).mockResolvedValue(pending);
  await mount(overview([pending], [{ ...task, status: 'TODAY' }]));
  act(() => choice().props.onPress());
  mockOwner = 2;
  client.setQueryData(['auth', 'me'], { id: 2 });
  const next = { ...pending, serviceDate: nextDate };
  jest.mocked(goalOccurrenceApi.forTask).mockResolvedValue(next);
  await act(async () => {
    screen.update(tree(overview([next], [{ ...task, status: 'TODAY' }], nextDate)));
  });
  await settle();
  expect(checkbox().props.accessibilityLabel).toContain('영단어 30개 외우기');
  expect(goalOccurrenceApi.saveResult).not.toHaveBeenCalled();
  expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(2);
});
it('keeps occurrence requery ahead of Tasks after undo and never replays a stale DONE', async () => {
  const requery = deferred<GoalPlanOccurrenceResponse[]>();
  jest
    .mocked(goalOccurrenceApi.list)
    .mockResolvedValueOnce([standard])
    .mockReturnValue(requery.promise);
  await mount(
    <>
      <QueryHarness />
      <MutationHarness />
    </>,
  );
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  let result!: Promise<unknown>;
  act(() => {
    result = mutation.mutateAsync({ type: 'cancel-result', occurrence: minimum });
  });
  await settle();
  expect(goalOccurrenceApi.cancelResult).toHaveBeenCalledWith(1, { occurrenceVersion: 8 });
  expect(invalidate.mock.calls.some(([filter]) => filter?.queryKey === taskQueryKeys.all)).toBe(
    false,
  );
  await act(async () => {
    requery.resolve([pending]);
    await result;
  });
  expect(invalidate.mock.calls.some(([filter]) => filter?.queryKey === taskQueryKeys.all)).toBe(
    true,
  );
  expect(goalOccurrenceApi.cancelResult).toHaveBeenCalledTimes(1);
});
it.each(['response-loss', '409'] as const)(
  'real row %s rechecks without automatic replay or version rebase',
  async (kind) => {
    jest.mocked(goalOccurrenceApi.forTask).mockResolvedValue(pending);
    jest
      .mocked(goalOccurrenceApi.saveResult)
      .mockRejectedValue(Object.assign(new Error(kind), { status: kind === '409' ? 409 : 503 }));
    await mount(overview([pending], [{ ...task, status: 'TODAY' }]));
    act(() => choice().props.onPress());
    const press = checkbox().props.onPress;
    act(() => {
      press();
      press();
    });
    await settle();
    expect(goalOccurrenceApi.saveResult).toHaveBeenCalledTimes(1);
    expect(goalOccurrenceApi.saveResult).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        occurrenceVersion: 8,
        actionVariant: 'MINIMUM',
        nextActionPatchKind: 'KEEP',
        practicedAt: expect.any(String),
        practicedTimeZone: expect.any(String),
      }),
    );
    expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(2);
    expect(checkbox().props.disabled).toBe(true);
    expect(checkbox().props.accessibilityLabel).toContain(
      kind === '409' ? '영단어 30개 외우기' : '영단어 3개 읽기',
    );
    expect(mockComplete).not.toHaveBeenCalled();
  },
);

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

it.each([false, true])('adjusts only the light pending Today outline (dark=%s)', async (dark) => {
  mockDark = dark;
  const row = (status: 'TODAY' | 'DONE') => (
    <TodayItemRow
      task={{ ...task, status }}
      doneColor="#887DA1"
      isCompleting={false}
      completionDisabled={false}
      onRefresh={async () => {}}
      onOpen={jest.fn()}
      onComplete={jest.fn()}
    />
  );
  await mount(row('TODAY'));
  const icon = () => screen.root.findByType(MaterialCommunityIcons).props;
  expect(icon()).toMatchObject({
    name: 'checkbox-blank-circle-outline',
    size: 24,
    color: dark ? darkTheme.colors.textSecondary : '#7B8797',
  });
  if (!dark) {
    // #F2F2F2 is the darkest possible 0D-alpha goal tint over white.
    for (const background of ['#F8FAFC', '#F2F2F2']) {
      expect(
        (luminance(background) + 0.05) / (luminance(icon().color) + 0.05),
      ).toBeGreaterThanOrEqual(3);
    }
  }
  act(() => screen.update(tree(row('DONE'))));
  expect(icon()).toMatchObject({ name: 'checkbox-marked-circle', size: 24, color: '#887DA1' });
});
