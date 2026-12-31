import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StyleSheet } from 'react-native';

import { ApiClientError } from '@/services/api/api-error';
import { taskApi } from '@/features/tasks/task-api';
import { taskQueryKeys } from '@/features/tasks/task-query-keys';
import { moveTaskToDate } from '@/features/tasks/move-task-to-date';
import { replaceUserQueryCache } from '@/features/auth/auth-query-cache';
import type { AuthenticatedUserResponse, TaskQuickCaptureResponse } from '@/types';
import { QuickCapture } from '../quick-capture';

const mockPush = jest.fn();
let mockToday = '2026-12-29';
let mockDark = false;
jest.mock('react-native/Libraries/Components/TextInput/TextInput', () => ({
  default: 'TextInput',
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/services/time/use-app-today', () => ({ useAppToday: () => mockToday }));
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
jest.mock('@/components/ui', () => ({
  uiAuditProps: () => ({}),
  AppIcon: 'AppIcon',
  AppText: 'AppText',
  Button: 'Button',
  Card: 'Card',
  IconButton: 'IconButton',
  InlineNotice: 'InlineNotice',
}));
jest.mock('@/theme', () => ({
  radii: {},
  sizes: {},
  spacing: {},
  useMobileLayout: () => ({ screenPadding: 16 }),
  useAppTheme: () => ({
    colors: {
      danger: 'danger',
      primary: 'focus',
      surface: mockDark ? '#22231F' : '#FFFFFF',
      surfaceMuted: mockDark ? '#2C2E29' : '#F8FAFC',
    },
  }),
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function response(id: number, title = '저장 A'): TaskQuickCaptureResponse {
  return {
    task: { id, title, type: 'TODO', status: 'TODAY', plannedDate: '2026-12-29' },
  } as TaskQuickCaptureResponse;
}
const knownMessage =
  'TODO 빠른 등록은 시각 또는 반복 표현을 지원하지 않습니다. 날짜만 입력해주세요.';
const timingNotice = '시각·반복은 ‘일정’에서 설정해 주세요.';
let screen: ReactTestRenderer;
let client: QueryClient;
const captured = jest.fn();
let owner = 1;
let expanded = true;
const render = () => (
  <QueryClientProvider client={client}>
    <QuickCapture
      key={owner}
      isExpanded={expanded}
      onExpandedChange={jest.fn()}
      onCaptured={captured}
    />
  </QueryClientProvider>
);
const input = () => screen.root.findByProps({ accessibilityLabel: '빠르게 할 일 기록' });
const notices = () => screen.root.findAllByType('InlineNotice' as never);
const success = () => notices().filter((node) => node.props.tone === 'success');
const submit = (value: string) =>
  act(() => {
    input().props.onChangeText(value);
  });
const enter = () => act(() => input().props.onSubmitEditing());
const update = () => act(() => screen.update(render()));
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 5));
beforeEach(() => {
  jest.clearAllMocks();
  mockToday = '2026-12-29';
  mockDark = false;
  owner = 1;
  expanded = true;
  client = new QueryClient({ defaultOptions: { mutations: { retry: false, gcTime: Infinity } } });
  client.setQueryData(['auth', 'me'], { id: 1 });
  act(() => {
    screen = create(render(), { createNodeMock: () => ({ focus: jest.fn() }) });
  });
});
afterEach(() => {
  act(() => screen.unmount());
  client.clear();
});

test.each([false, true])(
  '오류 입력면은 blur 뒤에도 선택한 surface를 유지하고 정상 muted와 초점 링을 보존한다 (dark=%s)',
  async (dark) => {
    mockDark = dark;
    update();
    const surface = dark ? '#22231F' : '#FFFFFF';
    const muted = dark ? '#2C2E29' : '#F8FAFC';
    const appearance = () => StyleSheet.flatten(input().props.style);
    expect(appearance().backgroundColor).toBe(muted);
    act(() => input().props.onFocus());
    expect(appearance().backgroundColor).toBe(surface);
    expect(appearance().outlineWidth).toBe(2);
    act(() => input().props.onBlur());
    expect(appearance().backgroundColor).toBe(muted);
    jest
      .mocked(taskApi.quickCapture)
      .mockRejectedValueOnce(
        new ApiClientError(knownMessage, { kind: 'api', status: 400, code: 10001 }),
      );
    submit('일요일 오후3시 장보기');
    await act(async () => {
      enter();
      await flush();
    });
    expect(appearance().backgroundColor).toBe(surface);
    expect(appearance().borderColor).toBe('danger');
    expect(input().props.accessibilityHint).toBe(timingNotice);
    act(() => input().props.onFocus());
    expect(appearance().outlineWidth).toBe(2);
    act(() => input().props.onBlur());
    expect(appearance().backgroundColor).toBe(surface);
    expect(appearance().outlineWidth).toBe(0);
    expect(input().props.value).toBe('일요일 오후3시 장보기');
    submit('수정한 원문');
    expect(input().props['aria-invalid']).toBeUndefined();
    expect(appearance().backgroundColor).toBe(muted);
  },
);

test.each([
  [new ApiClientError(knownMessage, { kind: 'api', status: 400, code: 10001 }), timingNotice],
  [
    new ApiClientError('시간 조회 중 알 수 없는 오류', { kind: 'api', status: 400, code: 10001 }),
    '시간 조회 중 알 수 없는 오류',
  ],
  [new ApiClientError(knownMessage, { kind: 'network', code: 10001 }), knownMessage],
  [new ApiClientError(knownMessage, { kind: 'timeout', code: 10001 }), knownMessage],
  [new ApiClientError(knownMessage, { kind: 'http', status: 401, code: 10001 }), knownMessage],
  [new Error(knownMessage), knownMessage],
])(
  '실제 TODO 요청의 확인된 거절만 UI에서 바꾸고 원 오류를 보존한다 [%#]',
  async (error, displayed) => {
    const originalMessage = error.message;
    jest
      .mocked(taskApi.quickCapture)
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(response(7));
    submit('일요일 오후 3시 장보기');
    await act(async () => {
      enter();
      await flush();
    });
    expect(taskApi.quickCapture).toHaveBeenCalledWith(
      expect.objectContaining({ requestedType: 'TODO' }),
    );
    expect(notices()).toHaveLength(1);
    expect(notices()[0].props).toMatchObject({ message: displayed, tone: 'danger' });
    expect(notices()[0].props.title).toBeUndefined();
    expect(input().props.value).toBe('일요일 오후 3시 장보기');
    expect(input().props.accessibilityHint).toBe(displayed);
    expect(input().props['aria-invalid']).toBe(true);
    expect(client.getMutationCache().getAll()[0].state.error).toBe(error);
    expect(error.message).toBe(originalMessage);
    submit('오늘 장보기');
    expect(input().props['aria-invalid']).toBeUndefined();
    expect(notices()).toHaveLength(0);
    await act(async () => {
      enter();
      await flush();
    });
    expect(success()).toHaveLength(1);
  },
);

test('자체 반복 거절과 기본/닫힌 안내도 자동 시각 해석을 약속하지 않는다', () => {
  expect(input().props.accessibilityHint).toBe(
    '날짜는 할 일의 계획일로 저장합니다. 시각·반복은 일정에서 직접 설정해 주세요.',
  );
  submit('매일 산책');
  enter();
  expect(notices()[0].props.message).toBe(timingNotice);
  expect(input().props.accessibilityHint).toBe(timingNotice);
  expect(taskApi.quickCapture).not.toHaveBeenCalled();
  expanded = false;
  update();
  expect(
    screen.root.findByProps({ accessibilityLabel: '빠르게 기록 열기' }).props.accessibilityHint,
  ).not.toContain('해석');
});

test('성공 → 내용 확인 → 삭제에 해당하는 cache 제거 → 복귀에 성공 안내가 남지 않는다', async () => {
  jest.mocked(taskApi.quickCapture).mockResolvedValueOnce(response(8));
  submit('저장 A');
  await act(async () => {
    enter();
    await flush();
  });
  expect(client.getQueryData(taskQueryKeys.detail(8))).toMatchObject({ title: '저장 A' });
  const detail = success()[0].props.action.props.children.find(
    (node: React.ReactElement<{ children: string }>) => node?.props.children === '내용 확인',
  );
  act(() => detail.props.onPress());
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/tasks/[taskId]', params: { taskId: '8' } });
  expect(success()).toHaveLength(0);
  expanded = false;
  update();
  client.removeQueries({ queryKey: taskQueryKeys.detail(8) });
  expanded = true;
  update();
  expect(success()).toHaveLength(0);
});

test('화면 이탈은 미저장 원문과 이미 표시된 오류를 보존한다', async () => {
  const error = new Error('네트워크 시간 조회 실패');
  jest.mocked(taskApi.quickCapture).mockRejectedValueOnce(error);
  submit('작성 중 원문');
  await act(async () => {
    enter();
    await flush();
  });
  expanded = false;
  update();
  expanded = true;
  update();
  expect(input().props.value).toBe('작성 중 원문');
  expect(notices()[0].props.message).toBe(error.message);
});

test.each(['blur', 'date', 'owner', 'unmount'])(
  'production mutation의 늦은 성공/settled/onCaptured는 새 초안과 새 오류를 바꾸지 않는다 [%s]',
  async (boundary) => {
    const old = deferred<TaskQuickCaptureResponse>();
    const fresh = deferred<TaskQuickCaptureResponse>();
    const latest = deferred<TaskQuickCaptureResponse>();
    jest
      .mocked(taskApi.quickCapture)
      .mockReturnValueOnce(old.promise)
      .mockReturnValueOnce(fresh.promise)
      .mockReturnValueOnce(latest.promise);
    submit('이전 요청');
    await act(async () => {
      enter();
      await flush();
    });
    expect(input().props.editable).toBe(false);
    if (boundary === 'blur') {
      expanded = false;
      update();
      expanded = true;
      update();
    }
    if (boundary === 'date') {
      mockToday = '2026-12-30';
      update();
    }
    if (boundary === 'owner') {
      await act(async () => {
        await replaceUserQueryCache(client, { id: 2 } as AuthenticatedUserResponse);
      });
      owner = 2;
      update();
    }
    if (boundary === 'unmount') {
      act(() => screen.unmount());
      act(() => {
        screen = create(render());
      });
    }
    submit('새 초안');
    await act(async () => {
      enter();
      await flush();
      fresh.reject(new Error('새 오류'));
      await flush();
    });
    await act(async () => {
      old.resolve(response(9, '과거 성공'));
      await flush();
    });
    expect(input().props.value).toBe('새 초안');
    expect(notices()[0].props.message).toBe('새 오류');
    expect(success()).toHaveLength(0);
    expect(captured).not.toHaveBeenCalled();
    if (boundary === 'owner') expect(client.getQueryData(taskQueryKeys.detail(9))).toBeUndefined();
    // The old settled callback must not unlock a different pending submission.
    submit('세 번째 초안');
    await act(async () => {
      enter();
      await flush();
    });
    enter();
    expect(taskApi.quickCapture).toHaveBeenCalledTimes(3);
    await act(async () => {
      latest.resolve(response(10, '현재 성공'));
      await flush();
    });
    expect(captured).toHaveBeenCalledTimes(1);
    expect(success()[0].props.title).toBe('현재 성공');
  },
);

test('이탈 중 늦은 실패도 새 오류를 덮지 않는다', async () => {
  const old = deferred<TaskQuickCaptureResponse>();
  jest
    .mocked(taskApi.quickCapture)
    .mockReturnValueOnce(old.promise)
    .mockRejectedValueOnce(new Error('현재 오류'));
  submit('이전');
  await act(async () => {
    enter();
    await flush();
  });
  expanded = false;
  update();
  expanded = true;
  update();
  submit('현재');
  await act(async () => {
    enter();
    await flush();
  });
  await act(async () => {
    old.reject(new Error('과거 오류'));
    await flush();
  });
  expect(notices()[0].props.message).toBe('현재 오류');
  expect(input().props.value).toBe('현재');
});

test('이전 settled가 새 pending 요청의 중복 제출을 허용하지 않는다', async () => {
  const old = deferred<TaskQuickCaptureResponse>();
  const fresh = deferred<TaskQuickCaptureResponse>();
  jest
    .mocked(taskApi.quickCapture)
    .mockReturnValueOnce(old.promise)
    .mockReturnValueOnce(fresh.promise);
  submit('이전');
  await act(async () => {
    enter();
    await flush();
  });
  expanded = false;
  update();
  expanded = true;
  update();
  submit('현재');
  await act(async () => {
    enter();
    await flush();
  });
  await act(async () => {
    old.resolve(response(11));
    await flush();
  });
  enter();
  expect(taskApi.quickCapture).toHaveBeenCalledTimes(2);
  expect(input().props.editable).toBe(false);
  await act(async () => {
    fresh.reject(new Error('현재 요청 실패'));
    await flush();
  });
  expect(notices()[0].props.message).toBe('현재 요청 실패');
  expect(captured).not.toHaveBeenCalled();
});

test.each(['blur', 'date', 'owner', 'late-error'])(
  '실제 오늘 이동 mutation의 늦은 응답도 현재 오류를 보존한다 [%s]',
  async (boundary) => {
    const saved = response(12);
    saved.task.status = 'INBOX';
    const moving = deferred<typeof saved.task>();
    jest
      .mocked(taskApi.quickCapture)
      .mockResolvedValueOnce(saved)
      .mockRejectedValueOnce(new Error('새 기록 오류'));
    jest.mocked(moveTaskToDate).mockReturnValueOnce(moving.promise);
    submit('이동할 기록');
    await act(async () => {
      enter();
      await flush();
    });
    const move = success()[0].props.action.props.children.find(
      (node: React.ReactElement<{ children: string }>) => node?.props.children === '오늘로 옮기기',
    );
    await act(async () => {
      move.props.onPress();
      await flush();
    });
    if (boundary === 'blur' || boundary === 'late-error') {
      expanded = false;
      update();
      expanded = true;
      update();
    }
    if (boundary === 'date') {
      mockToday = '2026-12-30';
      update();
    }
    if (boundary === 'owner') {
      await act(async () => {
        await replaceUserQueryCache(client, { id: 2 } as AuthenticatedUserResponse);
      });
      owner = 2;
      update();
    }
    submit('현재 원문');
    await act(async () => {
      enter();
      await flush();
    });
    await act(async () => {
      if (boundary === 'late-error') moving.reject(new Error('과거 이동 오류'));
      else moving.resolve({ ...saved.task, status: 'TODAY' });
      await flush();
    });
    expect(success()).toHaveLength(0);
    expect(input().props.value).toBe('현재 원문');
    expect(notices()[0].props.message).toBe('새 기록 오류');
    if (boundary === 'owner') expect(client.getQueryData(taskQueryKeys.detail(12))).toBeUndefined();
  },
);

test('오늘 이동의 실패는 저장 결과를 보존해 재시도하고 다른 항목 응답은 결과를 교체하지 않는다', async () => {
  const saved = response(13, '이동할 기록');
  saved.task.status = 'INBOX';
  const error = new Error('이동 실패');
  jest.mocked(taskApi.quickCapture).mockResolvedValueOnce(saved);
  jest
    .mocked(moveTaskToDate)
    .mockRejectedValueOnce(error)
    .mockResolvedValueOnce({ ...saved.task, id: 99, status: 'TODAY' })
    .mockResolvedValueOnce({ ...saved.task, status: 'TODAY' });
  const move = () =>
    success()[0].props.action.props.children.find(
      (node: React.ReactElement<{ children: string }>) => node?.props.children === '오늘로 옮기기',
    );
  submit('이동할 기록');
  await act(async () => {
    enter();
    await flush();
  });
  expect(input().props.value).toBe('');
  expect(captured).toHaveBeenCalledTimes(1);
  await act(async () => {
    move().props.onPress();
    move().props.onPress();
    await flush();
  });
  expect(moveTaskToDate).toHaveBeenCalledTimes(1);
  expect(success()[0].props.title).toBe('이동할 기록');
  expect(notices().find((node) => node.props.tone === 'danger')?.props.message).toBe('이동 실패');
  expect(
    client
      .getMutationCache()
      .getAll()
      .find((mutation) => mutation.state.error)?.state.error,
  ).toBe(error);
  await act(async () => {
    move().props.onPress();
    await flush();
  });
  expect(success()[0].props.title).toBe('이동할 기록');
  expect(move()).toBeDefined();
  expect(notices().filter((node) => node.props.tone === 'danger')).toHaveLength(0);
  await act(async () => {
    move().props.onPress();
    await flush();
  });
  expect(moveTaskToDate).toHaveBeenCalledTimes(3);
  expect(moveTaskToDate).toHaveBeenLastCalledWith(13, expect.any(String));
  expect(move()).toBeUndefined();
  expect(captured).toHaveBeenCalledTimes(1);
});
