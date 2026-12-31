import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import TodayScreen from '@/app/(tabs)/index';

const mockRefetch = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ push: mockPush, setParams: jest.fn() }),
}));
jest.mock('@/services/time/use-app-today', () => ({ useAppToday: () => '2026-12-01' }));
jest.mock('@/components/ui', () => ({ Screen: 'Screen', InlineNotice: 'InlineNotice' }));
jest.mock('@/features/auth', () => ({
  getGuestMergeNoticeMessage: jest.fn(),
  useAuthState: () => ({ user: { id: 1 } }),
}));
jest.mock('@/features/today', () => ({
  TodayOverview: 'TodayOverview',
  TodayCaptureDock: 'TodayCaptureDock',
  QuickCapture: 'QuickCapture',
  useTodayOverview: () => ({ isPending: false, isRefreshing: false, refetch: mockRefetch }),
}));
jest.mock('@/theme', () => ({ spacing: {}, useAppTheme: () => ({ colors: {} }) }));
let screen: ReactTestRenderer;
beforeEach(() => {
  jest.clearAllMocks();
  act(() => {
    screen = create(<TodayScreen />);
  });
});
afterEach(() => act(() => screen.unmount()));
const node = (name: string) => screen.root.findByType(name as never);

test('기록함 바로가기는 기존 빠른 작성을 열지 않는다', () => {
  act(() => node('TodayCaptureDock').props.onOpenInbox());
  expect(mockPush).toHaveBeenCalledWith('/today/inbox');
  expect(screen.root.findAllByType('QuickCapture' as never)).toHaveLength(0);
});

test('the scroll screen owns the reading region while the dock and composer stay outside it', () => {
  const reading = screen.root.findByProps({ testID: 'today-reading-viewport' });
  expect(reading.findAllByType('Screen' as never)).toHaveLength(1);
  expect(reading.findAllByType('TodayCaptureDock' as never)).toHaveLength(0);
  act(() => node('TodayCaptureDock').props.onCreateTask());
  expect(node('QuickCapture').props.isExpanded).toBe(true);
  expect(reading.findAllByType('QuickCapture' as never)).toHaveLength(0);
  act(() => node('QuickCapture').props.onExpandedChange(false));
  expect(screen.root.findAllByType('QuickCapture' as never)).toHaveLength(0);
  expect(node('TodayCaptureDock')).toBeDefined();
});
test('pull-to-refresh remains wired to the current overview', () => {
  node('Screen').props.scrollViewProps.refreshControl.props.onRefresh();
  expect(mockRefetch).toHaveBeenCalledTimes(1);
});
test('schedule and idea still use the existing full form routes', () => {
  act(() => node('TodayCaptureDock').props.onCreateTask());
  node('QuickCapture').props.onCreateIdea();
  node('QuickCapture').props.onCreateSchedule();
  expect(mockPush).toHaveBeenNthCalledWith(1, {
    pathname: '/tasks/new',
    params: { type: 'IDEA', quickCapture: '1' },
  });
  expect(mockPush).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({
      pathname: '/tasks/new',
      params: expect.objectContaining({ type: 'SCHEDULE', quickCapture: '1' }),
    }),
  );
});

test('첫 설치의 오늘 화면은 자동 시간 제안을 연결하지 않는다', () => {
  act(() => node('TodayCaptureDock').props.onCreateTask());
  expect(node('QuickCapture').props.onConvert).toBeUndefined();
  expect(mockPush).not.toHaveBeenCalled();
});
