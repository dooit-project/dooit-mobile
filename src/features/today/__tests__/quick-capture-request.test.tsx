import React from 'react';
import { create, act } from 'react-test-renderer';

import { QuickCapture } from '../quick-capture';

const mockMutate = jest.fn();
const mockReset = jest.fn();
const mockMoveReset = jest.fn();
jest.mock('react-native/Libraries/Components/TextInput/TextInput', () => ({
  default: 'TextInput',
}));
const mockRequest: { isPending: boolean; error?: Error } = { isPending: false };
jest.mock('@/features/tasks', () => ({
  getQuickCaptureResultMessage: jest.fn(),
  useQuickCaptureTask: () => ({ mutate: mockMutate, reset: mockReset, ...mockRequest }),
  useMoveTaskToToday: () => ({ reset: mockMoveReset, isPending: false }),
}));
jest.mock('@/services/time/use-app-today', () => ({ useAppToday: () => '2026-10-18' }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('@/theme', () => ({
  radii: {},
  sizes: {},
  spacing: { 3: 12 },
  useMobileLayout: () => ({ screenPadding: 16 }),
  useAppTheme: () => ({ colors: {} }),
}));
jest.mock('@/components/ui', () => ({
  uiAuditProps: () => ({}),
  AppIcon: 'AppIcon',
  AppText: 'AppText',
  Button: 'Button',
  Card: 'Card',
  IconButton: 'IconButton',
  InlineNotice: 'InlineNotice',
}));

test('할 일 메뉴의 한 줄 기록은 TODO를 명시해 날짜가 있어도 유형을 보존한다', () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-10-18T14:00:00Z'));
  mockMutate.mockClear();
  const openSchedule = jest.fn();
  const openIdea = jest.fn();
  const expandedChange = jest.fn();
  let screen: ReturnType<typeof create>;
  act(() => {
    screen = create(
      <QuickCapture
        isExpanded
        onExpandedChange={expandedChange}
        onCreateSchedule={openSchedule}
        onCreateIdea={openIdea}
      />,
    );
  });
  const input = screen!.root.findByProps({ accessibilityLabel: '빠르게 할 일 기록' });
  act(() => input.props.onChangeText('  내일 영단어 30개  '));
  // A mutation can still report idle until the next render. Every exit/edit path shares the lock.
  act(() => {
    input.props.onSubmitEditing();
    input.props.onSubmitEditing();
    screen!.root.findByProps({ accessibilityLabel: '일정 추가' }).props.onPress();
    screen!.root.findByProps({ accessibilityLabel: '아이디어 추가' }).props.onPress();
    screen!.root.findByProps({ accessibilityLabel: '빠른 기록 닫기' }).props.onPress();
    input.props.onChangeText('잠금 중 수정');
  });
  expect(mockMutate).toHaveBeenCalledTimes(1);
  expect(mockMutate).toHaveBeenCalledWith(
    {
      text: '내일 영단어 30개',
      referenceDate: '2026-10-18',
      requestedType: 'TODO',
      timeZone: 'Asia/Seoul',
    },
    expect.any(Object),
  );
  expect(input.props.value).toBe('  내일 영단어 30개  ');
  expect(openSchedule).not.toHaveBeenCalled();
  expect(openIdea).not.toHaveBeenCalled();
  expect(expandedChange).not.toHaveBeenCalled();
  act(() => screen!.unmount());
  jest.clearAllTimers();
  jest.useRealTimers();
});

test('입력만으로 저장하지 않고 오늘의 다음 일요일 일정 전환을 제안한다', () => {
  mockMutate.mockClear();
  let screen: ReturnType<typeof create>;
  const convert = jest.fn();
  act(() => {
    screen = create(<QuickCapture isExpanded onExpandedChange={jest.fn()} onConvert={convert} />);
  });
  const input = screen!.root.findByProps({ accessibilityLabel: '빠르게 할 일 기록' });
  act(() => input.props.onChangeText('  일요일 오후 3시 장보기  '));
  expect(mockMutate).not.toHaveBeenCalled();
  const suggestion = screen!.root.findAllByProps({
    accessibilityLabel: '2026-10-18 일요일 오후 3시, 일정으로 전환',
  })[0];
  expect(suggestion).toBeDefined();
  act(() => suggestion.props.onPress());
  expect(convert).toHaveBeenCalledWith(
    expect.objectContaining({ date: '2026-10-18', startTime: '15:00', title: '장보기' }),
  );
  expect(input.props.value).toBe('  일요일 오후 3시 장보기  ');
  expect(mockMutate).not.toHaveBeenCalled();
  act(() => screen!.unmount());
});

test.each(['', '   ', '내일 오후 세 시 장보기', '오늘 15:5 회의', '매일 산책'])(
  '서버에서 흘려보낼 시간·반복은 무시해 저장하지 않는다 [%s]',
  (value) => {
    mockMutate.mockClear();
    let screen: ReturnType<typeof create>;
    act(() => {
      screen = create(<QuickCapture isExpanded onExpandedChange={jest.fn()} />);
    });
    const input = screen!.root.findByProps({ accessibilityLabel: '빠르게 할 일 기록' });
    act(() => input.props.onChangeText(value));
    act(() => input.props.onSubmitEditing());
    expect(mockMutate).not.toHaveBeenCalled();
    expect(input.props.value).toBe(value);
    expect(screen!.root.findByType('InlineNotice' as never).props.message).toBe(
      value.trim() ? '시각·반복은 ‘일정’에서 설정해 주세요.' : '기록할 내용을 입력해 주세요.',
    );
    act(() => screen!.unmount());
  },
);

test.each([false, true])(
  '거절 후 같은 계정의 열린 입력에만 초점을 돌린다 (계정 변경 %s)',
  (changed) => {
    jest.useFakeTimers();
    mockMutate.mockClear();
    const focus = jest.fn();
    const render = (owner: number) => (
      <QuickCapture key={owner} isExpanded onExpandedChange={jest.fn()} />
    );
    let screen!: ReturnType<typeof create>;
    try {
      act(() => {
        screen = create(render(1), { createNodeMock: () => ({ focus }) });
      });
      const input = () => screen.root.findByProps({ accessibilityLabel: '빠르게 할 일 기록' });
      act(() => input().props.onChangeText('일요일 오후 3시 장보기'));
      act(() => {
        input().props.onSubmitEditing();
        input().props.onSubmitEditing();
        mockRequest.isPending = true;
        screen.update(render(1));
      });
      expect(mockMutate).toHaveBeenCalledTimes(1);
      expect(input().props.editable).toBe(false);
      focus.mockClear();
      act(() => {
        mockRequest.isPending = false;
        mockRequest.error = new Error('시간 지정 불가');
        mockMutate.mock.calls[0][1].onError(mockRequest.error);
        mockMutate.mock.calls[0][1].onSettled();
        screen.update(render(1));
      });
      expect(input().props['aria-invalid']).toBe(true);
      expect(input().props.accessibilityHint).toContain('시간 지정 불가');
      expect(input().props.value).toBe('일요일 오후 3시 장보기');
      if (changed) {
        mockRequest.error = undefined;
        act(() => screen.update(render(2)));
        expect(input().props.value).toBe('');
      }
      act(() => jest.runOnlyPendingTimers());
      expect(focus).toHaveBeenCalledTimes(changed ? 0 : 1);
    } finally {
      act(() => screen.unmount());
      mockRequest.error = undefined;
      mockRequest.isPending = false;
      jest.useRealTimers();
    }
  },
);

test.each([
  '일요일 오후 3시 장보기',
  '일요일 오후 3시 반 다될때쯤 출발',
  '일요일 오후 3시 반 오 분이 지난 시각에 출발',
  '일요일 오후 3시 반 십 분 전엔 출발',
  '일요일 오후 3시 반 조금 지나야 출발',
])('자동 제안을 연결하지 않은 입력은 원문과 직접 일정 경로를 유지한다 [%s]', (value) => {
  mockMutate.mockClear();
  const openSchedule = jest.fn();
  const openIdea = jest.fn();
  let screen!: ReturnType<typeof create>;
  act(() => {
    screen = create(
      <QuickCapture
        isExpanded
        onExpandedChange={jest.fn()}
        onCreateSchedule={openSchedule}
        onCreateIdea={openIdea}
      />,
    );
  });
  try {
    const input = screen.root.findByProps({ accessibilityLabel: '빠르게 할 일 기록' });
    act(() => input.props.onChangeText(value));
    expect(input.props.value).toBe(value);
    expect(input.props.accessibilityHint).toBe(
      '날짜는 할 일의 계획일로 저장합니다. 시각·반복은 일정에서 직접 설정해 주세요.',
    );
    expect(input.props.accessibilityHint).not.toContain('전환을 제안');

    expect(
      screen.root.findAll(
        (n) =>
          typeof n.props.accessibilityLabel === 'string' &&
          n.props.accessibilityLabel.includes('일정으로 전환'),
      ),
    ).toHaveLength(0);
    act(() => screen.root.findByProps({ accessibilityLabel: '일정 추가' }).props.onPress());
    expect(openSchedule).toHaveBeenCalledTimes(1);
    expect(mockMutate).not.toHaveBeenCalled();
  } finally {
    act(() => screen.unmount());
  }
});
