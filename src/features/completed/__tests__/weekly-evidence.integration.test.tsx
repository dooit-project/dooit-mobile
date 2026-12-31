import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { AppText, Button } from '@/components/ui';
import { ddayApi } from '@/features/dday/dday-api';
import { goalApi } from '@/features/goals/goal-api';
import { goalOccurrenceApi } from '@/features/goals/goal-occurrence-api';
import { readPlanGoalPreferences } from '@/features/goals/plan-goal-preferences';
import { taskApi } from '@/features/tasks';
import type { GoalResponse, GoalPlanOccurrenceResponse, TaskResponse } from '@/types';

import { WeeklyEvidenceOverview } from '../weekly-evidence-overview';

let mockOwner = 1;
let mockGoal: string | string[] | undefined;
const mockSetParams = jest.fn();
jest.mock('@/features/auth', () => ({
  useAuthState: () => ({ status: 'registered', user: { id: mockOwner } }),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: () => {},
  useLocalSearchParams: () => ({ goal: mockGoal }),
  useRouter: () => ({ push: jest.fn(), setParams: mockSetParams }),
}));
jest.mock('@/features/goals/plan-goal-preferences', () => ({ readPlanGoalPreferences: jest.fn() }));
jest.mock('@/features/tasks', () => ({
  taskApi: { getDone: jest.fn() },
  taskQueryKeys: jest.requireActual('@/features/tasks/task-query-keys').taskQueryKeys,
}));
jest.mock('@/features/dday', () => ({
  useDdayGoalColors: () => ({ 7: '#3B82F6' }),
  getDdayGoalFallbackColor: () => '#B38A45',
}));
jest.mock('@/components/ui/app-icon', () => ({ AppIcon: () => null }));
jest.mock('@/services/time/use-app-today', () => ({ useAppToday: () => '2026-12-26' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: jest.requireActual('react-native').View,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

let client: QueryClient;
let screen: ReactTestRenderer;
const day = '2026-12-26';
const book = { id: 1, type: 'TODO', title: '책 10쪽 읽기', status: 'DONE' } as TaskResponse;
const goal = { id: 7, title: '일회 목표', status: 'ARCHIVED' } as GoalResponse;
const occurrence = {
  id: 20,
  linkedTaskId: 1,
  goalId: 7,
  status: 'PRACTICED',
  serviceDate: '2026-12-25',
  snapshotGoalTitle: '매일 책 읽기',
  snapshotStandardActionText: '책 10쪽 읽기',
  snapshotMinimumActionText: '책 한 쪽',
  result: { actionVariant: 'MINIMUM' },
} as GoalPlanOccurrenceResponse;
const tree = () => (
  <QueryClientProvider client={client}>
    <WeeklyEvidenceOverview />
  </QueryClientProvider>
);
const copy = () => screen.root.findAllByType(AppText).map((n) => n.props.children);
const colors = () =>
  screen.root
    .findAll((n) => Array.isArray(n.props.style) && n.props.style[0]?.width === 10)
    .map((n) => n.props.style[1].backgroundColor);
async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 12));
  });
}
async function mount() {
  await act(async () => {
    screen = create(tree());
  });
  await flush();
  await flush();
}
beforeEach(() => {
  mockOwner = 1;
  mockGoal = undefined;
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  client.setQueryData(['auth', 'me'], { id: mockOwner });
  jest
    .mocked(taskApi.getDone)
    .mockImplementation(async (date) => (date === day ? [book, book] : []));
  jest.spyOn(goalApi, 'list').mockResolvedValue([goal]);
  jest.spyOn(goalOccurrenceApi, 'forTask').mockResolvedValue(null);
  jest
    .mocked(readPlanGoalPreferences)
    .mockResolvedValue({ selected: null, order: [], colors: { 'goal:7': '#887DA1' } });
});
afterEach(() => {
  act(() => screen?.unmount());
  client.clear();
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

it('does not call unresolved practice ordinary and keeps the same ID in two namespaces', async () => {
  let resolve!: (value: GoalPlanOccurrenceResponse) => void;
  const delayed = new Promise<GoalPlanOccurrenceResponse>((yes) => {
    resolve = yes;
  });
  jest
    .mocked(goalOccurrenceApi.forTask)
    .mockImplementation(async (id) => (id === 1 ? delayed : null));
  jest
    .mocked(taskApi.getDone)
    .mockImplementation(async (date) =>
      date === day
        ? [book, book, { ...book, id: 2, ddayGoalId: 7, ddayGoalTitle: '기존 목표' }]
        : [],
    );
  await mount();
  expect(copy()).not.toContain('일상의 기록');
  resolve(occurrence);
  await flush();
  expect(copy()).toEqual(
    expect.arrayContaining(['매일 책 읽기', '책 한 쪽', '작은 행동', '기존 목표']),
  );
  expect(colors()).toEqual(expect.arrayContaining(['#887DA1', '#3B82F6']));
  expect(goalApi.list).not.toHaveBeenCalled();
  expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(2);
});

it('filters by the stored goal, keeps its snapshot, and clears without rereading the week', async () => {
  jest
    .mocked(taskApi.getDone)
    .mockImplementation(async (date) =>
      date === day
        ? [
            book,
            { ...book, id: 2, title: '산책하기', ddayGoalId: 7, ddayGoalTitle: '기존 목표' },
            { ...book, id: 3, title: '청소하기' },
          ]
        : [],
    );
  jest
    .mocked(goalOccurrenceApi.forTask)
    .mockImplementation(async (id) => (id === 1 ? occurrence : null));
  await mount();
  const buttons = () => screen.root.findAllByType(Button);
  const filters = buttons().filter((n) => n.props.children === '이 목표만 보기');
  expect(filters).toHaveLength(2);
  act(() => filters[0].props.onPress());
  expect(mockSetParams).toHaveBeenCalledWith({ goal: 'goal:7' });
  mockGoal = 'goal:7';
  await act(async () => screen.update(tree()));
  expect(copy()).toEqual(expect.arrayContaining(['매일 책 읽기', '책 한 쪽', '작은 행동']));
  expect(copy()).not.toContain('산책하기');
  expect(copy()).not.toContain('청소하기');
  mockGoal = 'dday:7';
  await act(async () => screen.update(tree()));
  expect(copy()).toContain('산책하기');
  expect(copy()).not.toContain('책 한 쪽');
  act(() =>
    buttons()
      .find((n) => n.props.children === '전체 기록 보기')!
      .props.onPress(),
  );
  expect(mockSetParams).toHaveBeenLastCalledWith({ goal: undefined });
  mockGoal = undefined;
  await act(async () => screen.update(tree()));
  expect(copy()).toEqual(expect.arrayContaining(['책 한 쪽', '산책하기', '청소하기']));
  expect(taskApi.getDone).toHaveBeenCalledTimes(7);
  expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(3);
  expect(goalApi.list).not.toHaveBeenCalled();
});

it('distinguishes a missing filter from an empty week and scopes the title to the account', async () => {
  mockGoal = 'goal:7';
  jest.mocked(taskApi.getDone).mockResolvedValue([]);
  await mount();
  expect(copy()).toContain('일회 목표');
  mockOwner = 2;
  client.setQueryData(['auth', 'me'], { id: mockOwner });
  jest.mocked(goalApi.list).mockResolvedValue([]);
  await act(async () => screen.update(tree()));
  await flush();
  await flush();
  expect(copy()).not.toContain('일회 목표');
  expect(copy()).toContain('목표가 없거나 사용할 수 없어요. 전체 기록을 확인해 주세요.');
});

it('only loads legacy metadata for a selected D-Day without matching records', async () => {
  mockGoal = 'dday:7';
  jest
    .spyOn(ddayApi, 'list')
    .mockResolvedValue([
      { id: 7, title: '기존 목표', daysLeft: 1, targetDate: '2026-12-27', createdAt: null },
    ]);
  await mount();
  await flush();
  expect(copy()).toContain('기존 목표');
  expect(copy()).not.toContain(book.title);
  expect(goalApi.list).not.toHaveBeenCalled();
});

it('never falls back to all records for malformed or repeated filter parameters', async () => {
  mockGoal = ['goal:7', 'dday:7'];
  await mount();
  expect(copy()).toContain('목표를 찾을 수 없어요');
  expect(copy()).not.toContain(book.title);
  expect(goalOccurrenceApi.forTask).not.toHaveBeenCalled();
});

it('offers retry instead of reporting an empty goal when a lookup fails', async () => {
  mockGoal = 'goal:7';
  jest
    .mocked(goalOccurrenceApi.forTask)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue(occurrence);
  await mount();
  expect(copy()).not.toContain(book.title);
  expect(goalApi.list).not.toHaveBeenCalled();
  const retry = screen.root
    .findAllByType(Button)
    .find((n) => n.props.children === '실천 기록 다시 확인')!;
  act(() => retry.props.onPress());
  await flush();
  expect(copy()).toContain('책 한 쪽');
});

it('keeps stale account data out while a goal list and a preference read finish late', async () => {
  let finishGoals!: (goals: GoalResponse[]) => void;
  let finishColor!: (value: Awaited<ReturnType<typeof readPlanGoalPreferences>>) => void;
  jest
    .mocked(taskApi.getDone)
    .mockImplementation(async (date) =>
      date === day ? [{ ...book, title: '계정 ' + mockOwner, linkedGoalId: 7 }] : [],
    );
  jest.mocked(goalApi.list).mockImplementationOnce(
    () =>
      new Promise((yes) => {
        finishGoals = yes;
      }),
  );
  jest.mocked(readPlanGoalPreferences).mockImplementationOnce(
    () =>
      new Promise((yes) => {
        finishColor = yes;
      }),
  );
  await mount();
  expect(copy()).toContain('계정 1');
  expect(copy()).not.toContain('일상의 기록');
  mockOwner = 2;
  client.setQueryData(['auth', 'me'], { id: mockOwner });
  await act(async () => screen.update(tree()));
  await flush();
  await flush();
  finishGoals([{ ...goal, title: '첫 계정 이름' }]);
  finishColor({ selected: null, order: [], colors: { 'goal:7': '#B8796F' } });
  await flush();
  expect(copy()).toEqual(expect.arrayContaining(['일회 목표', '계정 2']));
  expect(copy()).not.toContain('첫 계정 이름');
  expect(copy()).not.toContain('계정 1');
  expect(colors()).toContain('#887DA1');
  expect(colors()).not.toContain('#B8796F');
});

it('rejects a response for another task and retries only failed lookups', async () => {
  jest.mocked(goalOccurrenceApi.forTask).mockResolvedValueOnce({ ...occurrence, linkedTaskId: 2 });
  await mount();
  expect(copy()).toContain('목표 연결 미확인');
  expect(copy()).not.toContain('매일 책 읽기');
  const retry = screen.root
    .findAllByType(Button)
    .find((n) => n.props.children === '실천 기록 다시 확인')!;
  act(() => retry.props.onPress());
  await flush();
  expect(copy()).toContain('일상의 기록');
  expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(2);
});

it('counts the full week before expanding a group and bounds concurrent stored lookups', async () => {
  const records = Array.from({ length: 23 }, (_, i) => ({
    ...book,
    id: i + 1,
    title: `기록 ${i + 1}`,
  }));
  jest.mocked(taskApi.getDone).mockImplementation(async (date) => (date === day ? records : []));
  let release!: () => void;
  const blocked = new Promise<void>((yes) => {
    release = yes;
  });
  jest.mocked(goalOccurrenceApi.forTask).mockImplementation(async (id) => {
    await blocked;
    return id === 23 ? { ...occurrence, linkedTaskId: id } : null;
  });
  await mount();
  expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(6);
  release();
  await flush();
  expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(23);
  expect(copy()).toContain('매일 책 읽기');
  expect(copy()).not.toContain('기록 22');
  const more = screen.root
    .findAllByType(Button)
    .find((n) => n.props.accessibilityLabel === '일상의 기록의 남은 기록 2개 중 더 보기')!;
  act(() => more.props.onPress());
  expect(copy()).toContain('기록 22');
  expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(23);
});

it('does not dispatch queued reads for the previous account', async () => {
  const records = Array.from({ length: 12 }, (_, i) => ({ ...book, id: i + 1 }));
  jest
    .mocked(taskApi.getDone)
    .mockImplementation(async (date) => (date === day && mockOwner === 1 ? records : []));
  let release!: () => void;
  const blocked = new Promise<void>((yes) => {
    release = yes;
  });
  jest.mocked(goalOccurrenceApi.forTask).mockImplementation(async () => {
    await blocked;
    return null;
  });
  await mount();
  expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(6);
  mockOwner = 2;
  client.setQueryData(['auth', 'me'], { id: mockOwner });
  await act(async () => screen.update(tree()));
  release();
  await flush();
  expect(goalOccurrenceApi.forTask).toHaveBeenCalledTimes(6);
  expect(copy()).not.toContain('일상의 기록');
});
