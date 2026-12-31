import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { TextInput } from 'react-native';

import NewTaskScreen from '@/app/tasks/new';
import { beginScheduleDraft, releaseScheduleDraft } from '../quick-schedule-draft';

const mockCreate = jest.fn();
const mockSaved = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockCaptureId: string;
let mockOwner: number;
let mockError: Error | null;
let mockEntry: Record<string, string>;
let mockPending = false;
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ captureId: mockCaptureId, type: 'SCHEDULE', ...mockEntry }),
  useRouter: () => ({ canGoBack: () => true, back: mockBack, replace: mockReplace }),
}));
jest.mock('expo-router/react-navigation', () => ({ usePreventRemove: jest.fn() }));
jest.mock('@tanstack/react-query', () => ({ useQuery: () => ({}) }));
jest.mock('@/features/auth', () => ({ useAuthState: () => ({ user: { id: mockOwner } }) }));
jest.mock('@/features/dday/dday-api', () => ({ ddayApi: {} }));
jest.mock('@/features/tasks', () => ({
  TaskForm: jest.requireActual('../task-form').TaskForm,
  useCreateTask: () => ({ mutate: mockCreate, isPending: mockPending, error: mockError }),
  useTaskDdayGoal: () => ({ isPending: false }),
}));
jest.mock('@/theme', () => {
  const actual = jest.requireActual('@/theme');
  return { ...actual, useAppTheme: () => actual.lightTheme };
});
jest.mock('@/components/ui/app-icon', () => ({ AppIcon: () => null }));
jest.mock('@/components/ui/screen', () => ({ Screen: 'Screen' }));
jest.mock('@/features/notifications', () => ({
  NotificationPermissionPrompt: () => null,
  shouldPromptForNotificationPermission: () => false,
  getNotificationPermissionState: jest.fn(),
}));
jest.mock('@/services/preferences', () => ({ initializeAppPreferences: jest.fn() }));

let screen: ReactTestRenderer;
const input = (name: string) =>
  screen.root.findAllByType(TextInput).find((x) => x.props.accessibilityLabel === name);
const button = (name: string) =>
  screen.root.findAllByProps({ accessibilityLabel: name }).find((x) => x.props.onPress)!;
beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  mockError = null;
  mockEntry = {};
  mockPending = false;
  mockOwner = 5;
  mockCaptureId = beginScheduleDraft(
    mockOwner,
    { date: '2027-01-03', startTime: '15:00', title: '장보기', label: '일요일 오후 3시' },
    mockSaved,
  );
  act(() => {
    screen = create(<NewTaskScreen />);
  });
});

test.each(['1', '0'])('수동 일정의 명시된 진입에만 제목 첫 초점을 연결한다 [%s]', (entry) => {
  mockCaptureId = '';
  mockEntry = { quickCapture: entry };
  act(() => screen.update(<NewTaskScreen />));
  const title = input('Task 제목')!;
  expect(title.props.value).toBe('');
  expect(title.props.autoFocus).toBe(entry === '1');
  act(() => input('일정 시작 시간')!.props.onFocus());
  mockPending = true;
  mockOwner = 6;
  act(() => screen.update(<NewTaskScreen />));
  expect(input('Task 제목')).toBe(title);
  expect(input('Task 제목')!.props.editable).toBe(false);
});
afterEach(() => {
  act(() => screen?.unmount());
  releaseScheduleDraft(mockCaptureId);
  jest.useRealTimers();
});

test('양식 열기와 취소는 저장하지 않는다', () => {
  expect(input('Task 제목')?.props.value).toBe('장보기');
  expect(input('일정 날짜')?.props.value).toBe('2027-01-03');
  expect(input('일정 시작 시간')?.props.value).toBe('15:00');
  act(() => button('취소').props.onPress());
  expect(mockBack).toHaveBeenCalledTimes(1);
  expect(mockCreate).not.toHaveBeenCalled();
  expect(mockSaved).not.toHaveBeenCalled();
});

test('연속 저장을 차단하고 실패 후 입력을 보존하며 명시적 재시도만 허용한다', async () => {
  const press = button('저장하기').props.onPress;
  act(() => {
    press();
    press();
  });
  expect(mockCreate).toHaveBeenCalledTimes(1);
  expect(mockCreate.mock.calls[0][0]).toMatchObject({
    title: '장보기',
    type: 'SCHEDULE',
    allDay: false,
    startAt: '2027-01-03T15:00:00',
    endAt: null,
  });
  mockError = new Error('일시 오류');
  act(() => {
    mockCreate.mock.calls[0][1].onError(mockError);
    screen.update(<NewTaskScreen />);
  });
  expect(mockSaved).not.toHaveBeenCalled();
  expect(input('Task 제목')?.props.value).toBe('장보기');
  expect(screen.root.findByProps({ message: '일시 오류' })).toBeDefined();
  expect(screen.root.findAllByType(TextInput).every((node) => !node.props['aria-invalid'])).toBe(
    true,
  );
  act(() => input('Task 제목')!.props.onChangeText('장보기 수정'));
  act(() => button('저장하기').props.onPress());
  expect(mockCreate).toHaveBeenCalledTimes(2);
  expect(mockCreate.mock.calls[1][0].title).toBe('장보기 수정');
  await act(async () => {
    mockCreate.mock.calls[1][1].onSuccess({ id: 8 });
  });
  expect(mockSaved).toHaveBeenCalledTimes(1);
  expect(mockReplace).toHaveBeenCalledWith({
    pathname: '/tasks/[taskId]',
    params: { taskId: '8' },
  });
});

test('계정이 바뀌면 이전 입력과 저장 버튼을 노출하지 않는다', () => {
  mockOwner = 7;
  act(() => screen.update(<NewTaskScreen />));
  expect(input('Task 제목')).toBeUndefined();
  expect(button('저장하기')).toBeUndefined();
  expect(mockCreate).not.toHaveBeenCalled();
});
