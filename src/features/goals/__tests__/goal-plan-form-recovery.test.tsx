import React from 'react';
import { TextInput } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { Button, InlineNotice } from '@/components/ui';
import { TaskFormPropertyRow } from '@/features/tasks/task-form-property-row';
import type { GoalPlanResponse } from '@/types';
import { GoalPlanForm } from '../goal-plan-form';

jest.mock('@/components/ui/app-icon', () => ({ AppIcon: () => null }));
const mockMutate = jest.fn();
jest.mock('../use-goal-plans', () => ({
  useChangeGoalPlan: () => ({ isPending: false, mutateAsync: mockMutate }),
}));
jest.mock('@/services/time/use-app-today', () => ({ useAppToday: () => '2026-12-01' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/theme', () => {
  const actual = jest.requireActual('@/theme');
  return { ...actual, useAppTheme: () => actual.lightTheme };
});
let screen: ReactTestRenderer;
const done = jest.fn();
const plan = {
  id: 1,
  name: '기존 계획',
  status: 'ACTIVE',
  schedule: { startDate: '2026-12-01', days: ['MO'], timeZone: 'Asia/Seoul' },
  standardAction: { text: '원문' },
  minimumAction: null,
} as GoalPlanResponse;
function mount(existing?: GoalPlanResponse) {
  act(() => {
    screen = create(
      <GoalPlanForm
        goalId={1}
        goalTitle="목표"
        goalColor="#1769E0"
        plan={existing}
        onDone={done}
      />,
    );
  });
}
const button = (text: string) =>
  screen.root.findAllByType(Button).find((n) => n.props.children === text)!;
const press = (text: string) => act(() => button(text).props.onPress());
const input = (label: string) =>
  screen.root.findAllByType(TextInput).find((n) => n.props.accessibilityLabel === label)!;
const edit = (label: string, value: string) => act(() => input(label).props.onChangeText(value));
const row = (label: string) =>
  screen.root.findAllByType(TaskFormPropertyRow).find((n) => n.props.label === label)!;
beforeEach(() => {
  jest.useFakeTimers();
  mockMutate.mockReset();
  done.mockClear();
});
afterEach(() => {
  act(() => {
    screen?.unmount();
    jest.runOnlyPendingTimers();
  });
  jest.useRealTimers();
});
test('요일 오류 수정과 취소는 해당 ARIA를 정리하고 취소 전 매일을 복원한다', () => {
  mount();
  edit('할 일', '영단어 30개');
  act(() => row('반복').props.onPress());
  for (const day of ['월', '화', '수', '목', '금', '토', '일']) press(day);
  press('추가하기');
  expect(row('반복').props['aria-invalid']).toBe(true);
  press('설정 변경 취소');
  expect(row('반복').props.value).toBe('매일');
  expect(row('반복').props['aria-invalid']).toBeUndefined();
  act(() => row('반복').props.onPress());
  for (const day of ['월', '화', '수', '목', '금', '토', '일']) press(day);
  press('추가하기');
  press('월');
  press('완료');
  expect(row('반복').props['aria-describedby']).toBeUndefined();
  expect(input('할 일').props.value).toBe('영단어 30개');
});
test('다른 필드 수정은 현재 오류를 지우지 않고 날짜 취소는 원본을 복원한다', () => {
  mount();
  press('추가하기');
  act(() => row('반복').props.onPress());
  press('월');
  expect(input('할 일').props['aria-invalid']).toBe(true);
  edit('할 일', '초안');
  act(() => row('시작일').props.onPress());
  edit('시작일', '2026-02-30');
  press('추가하기');
  expect(input('시작일').props['aria-invalid']).toBe(true);
  press('설정 변경 취소');
  expect(row('시작일').props.value).toBe('오늘부터');
  expect(screen.root.findAllByType(InlineNotice)).toHaveLength(0);
});
test('상태 실패는 confirmation에 표시되고 중복을 막으며 실패 후 재시도와 취소가 초안을 보존한다', async () => {
  let reject!: (e: Error) => void;
  mockMutate.mockImplementationOnce(
    () =>
      new Promise((_, fail) => {
        reject = fail;
      }),
  );
  mount(plan);
  edit('할 일', '보존할 초안');
  press('잠시 멈추기');
  act(() => {
    button('확인').props.onPress();
    button('확인').props.onPress();
  });
  expect(mockMutate).toHaveBeenCalledTimes(1);
  await act(async () => {
    reject(new Error('통제된 실패'));
  });
  expect(screen.root.findAllByType(InlineNotice).some((n) => n.props.tone === 'danger')).toBe(true);
  expect(done).not.toHaveBeenCalled();
  press('취소');
  expect(input('할 일').props.value).toBe('보존할 초안');
  expect(input('할 일').props.editable).toBe(true);
  press('잠시 멈추기');
  mockMutate.mockResolvedValueOnce({});
  await act(async () => {
    await button('확인').props.onPress();
  });
  expect(mockMutate).toHaveBeenCalledTimes(2);
  expect(done).toHaveBeenCalledTimes(1);
});

test('서버 실패 안내는 다른 입력을 바꿔도 보존하고 재제출 때 정리한다', async () => {
  mockMutate.mockRejectedValueOnce(new Error('통제된 저장 실패'));
  mount();
  edit('할 일', '초안');
  await act(async () => {
    await button('추가하기').props.onPress();
  });
  const failure = screen.root.findByType(InlineNotice).props.message;
  act(() => row('반복').props.onPress());
  press('월');
  press('설정 변경 취소');
  edit('할 일', '수정한 초안');
  expect(screen.root.findByType(InlineNotice).props.message).toBe(failure);
  mockMutate.mockResolvedValueOnce({});
  await act(async () => {
    await button('추가하기').props.onPress();
  });
  expect(done).toHaveBeenCalledTimes(1);
});
