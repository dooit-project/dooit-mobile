/** @jest-environment jsdom */
import React, { act } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { taskApi } from '@/features/tasks/task-api';
import type { TaskQuickCaptureResponse } from '@/types';
import { QuickCapture } from '../quick-capture';

const { createRoot } = jest.requireActual('react-dom/client');
const mockFetch = jest.fn(() => Promise.reject(new Error('Unexpected network request')));
beforeAll(() => {
  // Expo's lazy native fetch getter is incompatible with JSDOM teardown. This test uses taskApi.
  Object.defineProperty(globalThis, 'fetch', { configurable: true, value: mockFetch });
});
jest.mock('react-native', () => jest.requireActual('react-native-web'));
// JSDOM resolves native modules even with react-native-web. ExpoSecureStore.web is empty.
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/services/time/use-app-today', () => ({ useAppToday: () => '2026-12-29' }));
jest.mock('@/features/notifications', () => ({ requestTaskNotificationSync: jest.fn() }));
jest.mock('@/features/daily-plan', () => ({ dailyPlanQueryKeys: { all: ['daily-plan'] } }));
jest.mock('@/features/tasks/task-api', () => ({ taskApi: { quickCapture: jest.fn() } }));
jest.mock('@/features/tasks/move-task-to-date', () => ({ moveTaskToDate: jest.fn() }));
jest.mock('@/features/tasks', () => ({
  ...jest.requireActual('@/features/tasks/quick-capture-presentation'),
  ...jest.requireActual('@/features/tasks/use-quick-capture-task'),
  ...jest.requireActual('@/features/tasks/use-move-task-to-today'),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('@/theme', () => ({
  radii: {},
  sizes: {},
  spacing: {},
  useMobileLayout: () => ({ screenPadding: 16 }),
  useAppTheme: () => ({ colors: {} }),
}));
jest.mock('@/components/ui', () => {
  const React = jest.requireActual('react');
  type MockProps = {
    children?: import('react').ReactNode;
    onPress?: () => void;
    disabled?: boolean;
    accessibilityLabel?: string;
    message?: string;
  };
  const button = (p: MockProps) =>
    React.createElement(
      'button',
      {
        onClick: p.onPress,
        disabled: p.disabled,
        'aria-label': p.accessibilityLabel,
      },
      p.children,
    );
  const copy = (p: MockProps) => React.createElement('div', null, p.children);
  return {
    uiAuditProps: () => ({}),
    AppIcon: () => null,
    AppText: copy,
    Card: copy,
    Button: button,
    IconButton: button,
    InlineNotice: (p: MockProps) => React.createElement('div', { role: 'alert' }, p.message),
  };
});

test('Web DOM의 실제 입력 잠금·중복 방지와 지연 응답 경계를 production QueryClient로 검사한다', async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  let resolveOld!: (response: TaskQuickCaptureResponse) => void;
  let rejectFresh!: (error: Error) => void;
  jest.mocked(taskApi.quickCapture).mockReturnValueOnce(
    new Promise((resolve) => {
      resolveOld = resolve;
    }),
  );
  jest.mocked(taskApi.quickCapture).mockReturnValueOnce(
    new Promise((_, reject) => {
      rejectFresh = reject;
    }),
  );
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false, gcTime: Infinity } },
  });
  client.setQueryData(['auth', 'me'], { id: 1 });
  const container = document.createElement('div');
  document.body.append(container);
  const root: { render: (node: React.ReactNode) => void; unmount: () => void } =
    createRoot(container);
  const captured = jest.fn();
  const expandedChange = jest.fn();
  const render = (expanded: boolean) =>
    root.render(
      <QueryClientProvider client={client}>
        <QuickCapture
          isExpanded={expanded}
          onExpandedChange={expandedChange}
          onCaptured={captured}
          onCreateSchedule={jest.fn()}
          onCreateIdea={jest.fn()}
        />
      </QueryClientProvider>,
    );
  const field = () =>
    container.querySelector<HTMLInputElement>('[aria-label="빠르게 할 일 기록"]')!;
  const add = () =>
    [...container.querySelectorAll('button')].find((e) => e.textContent === '추가')!;
  const edit = (value: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(
        field(),
        value,
      );
      field().dispatchEvent(new Event('input', { bubbles: true }));
    });
  const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 5));
  try {
    act(() => render(true));
    const oldField = field();
    expect(document.activeElement).toBe(oldField);
    edit('이전 원문');
    await act(async () => {
      add().click();
      await flush();
    });
    expect(taskApi.quickCapture).toHaveBeenCalledTimes(1);
    expect(field().readOnly).toBe(true);
    expect(field()).toBe(oldField);
    expect(field().value).toBe('이전 원문');
    expect(add().disabled).toBe(true);
    expect(container.querySelector<HTMLButtonElement>('[aria-label="일정 추가"]')!.disabled).toBe(
      true,
    );
    add().click();
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(expandedChange).not.toHaveBeenCalled();
    expect(taskApi.quickCapture).toHaveBeenCalledTimes(1);
    act(() => render(false));
    act(() => render(true));
    const currentField = field();
    expect(currentField).not.toBe(oldField);
    edit('현재 원문');
    await act(async () => {
      add().click();
      await flush();
    });
    expect(field().readOnly).toBe(true);
    act(() => field().blur());
    expect(document.activeElement).toBe(document.body);
    await act(async () => {
      rejectFresh(new Error('현재 오류'));
      await flush();
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 25));
    });
    await act(async () => {
      resolveOld({
        task: { id: 90, title: '과거 성공', type: 'TODO', status: 'INBOX' },
      } as TaskQuickCaptureResponse);
      await flush();
    });
    expect(field().value).toBe('현재 원문');
    expect(field()).toBe(currentField);
    expect(field().readOnly).toBe(false);
    expect(document.activeElement).toBe(currentField);
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(container.querySelector('[role="alert"]')!.textContent).toBe('현재 오류');
    expect(captured).not.toHaveBeenCalled();
    const escape = (options: KeyboardEventInit = {}) =>
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...options });
    const prevented = escape();
    prevented.preventDefault();
    field().dispatchEvent(prevented);
    field().dispatchEvent(escape({ isComposing: true }));
    field().dispatchEvent(escape({ keyCode: 229 }));
    document.body.dispatchEvent(escape());
    expect(expandedChange).not.toHaveBeenCalled();
    const close = escape();
    act(() => {
      field().dispatchEvent(close);
    });
    expect(close.defaultPrevented).toBe(true);
    expect(expandedChange).toHaveBeenCalledTimes(1);
    expect(expandedChange).toHaveBeenCalledWith(false);
    act(() => render(false));
    act(() => render(true));
    expect(field().value).toBe('현재 원문');
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(field());
    expect(mockFetch).not.toHaveBeenCalled();
  } finally {
    act(() => root.unmount());
    client.clear();
    container.remove();
  }
});
