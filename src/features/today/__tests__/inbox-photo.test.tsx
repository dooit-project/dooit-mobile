import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import InboxRoute from '@/app/today/inbox';
import { DetailSheet } from '@/components/ui';
import { TaskPhotoView } from '@/features/tasks/task-photo-view';
import { taskQueryKeys } from '@/features/tasks/task-query-keys';
import { taskApi } from '@/features/tasks/task-api';
import { saveInboxPhoto } from '@/features/tasks/task-photo-api';
import { ApiClientError, authApi } from '@/services/api';
import { getSession, saveSession } from '@/services/api/auth-session';
import { mockApiClient } from '@/services/api/mock-api-client';
import { queryClient, QueryProvider } from '@/providers/query-provider';
import { pickInboxPhoto } from '../pick-inbox-photo';

let mockFocused = true;
const mockCreate = jest.fn();
const mockPush = jest.fn();
const mockMove = jest.fn();
let mockNextKey = 0;
jest.mock('@/config', () => ({ env: { apiMode: 'mock' } }));
jest.mock('expo-crypto', () => ({
  randomUUID: () => 'cd425f8b-a8f2-40f5-b311-' + String(++mockNextKey).padStart(12, '0'),
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useNavigation: () => ({}),
  useIsFocused: () => mockFocused,
}));
jest.mock('expo-router/react-navigation', () => ({ usePreventRemove: jest.fn() }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('../pick-inbox-photo', () => ({ pickInboxPhoto: jest.fn() }));
jest.mock('@/features/auth', () => ({
  useAuthState: () => ({
    user: jest.requireActual('@/services/api/auth-session').getSession().owner,
  }),
}));
jest.mock('@/features/tasks', () => ({
  ...jest.requireActual('@/features/tasks/task-api'),
  ...jest.requireActual('@/features/tasks/task-query-keys'),
  useMoveTaskToToday: () => ({ mutate: mockMove }),
  useCreateInboxTask: () => ({ mutate: mockCreate }),
}));
jest.mock('@/components/ui', () => ({
  uiAuditProps: () => ({}),
  focusControl: jest.fn(),
  AppText: 'AppText',
  TextField: 'TextField',
  Button: 'Button',
  ConfirmDialog: 'ConfirmDialog',
  IconButton: 'IconButton',
  AppIcon: 'AppIcon',
  DetailSheet: ({ header, notice, footer, children }: Record<string, React.ReactNode>) => (
    <>
      {header}
      {notice}
      {children}
      {footer}
    </>
  ),
}));
jest.mock('@/theme', () => ({ spacing: {}, radii: {}, useAppTheme: () => ({ colors: {} }) }));

const image = {
  imageBase64:
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGN42GQDAAPnAaCXHCC7AAAAAElFTkSuQmCC',
  mediaType: 'image/png' as const,
  width: 1,
  height: 1,
};
const login = () => authApi.login({ email: 'demo@dooit.app', password: 'synthetic' });
let screen: ReactTestRenderer;
let client: QueryClient;
const pick = jest.mocked(pickInboxPhoto);
const sheet = () => (
  <QueryClientProvider client={client}>
    <InboxRoute />
  </QueryClientProvider>
);
const detail = (id: number) => (
  <QueryClientProvider client={client}>
    <TaskPhotoView taskId={id} />
  </QueryClientProvider>
);
const control = (label: string) => screen.root.findByProps({ accessibilityLabel: label }).props;
const button = (text: string) =>
  screen.root.findAllByType('Button' as never).find((node) => node.props.children === text)!.props;
const input = () => control('날짜 없이 기록하기');
const images = () => screen.root.findAllByType('Image' as never).length;
const flush = () => new Promise<void>((done) => setTimeout(done, 5));
async function mount() {
  await act(async () => {
    screen = create(sheet());
  });
  await act(flush);
}
function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

beforeEach(async () => {
  mockFocused = true;
  pick.mockReset().mockResolvedValue(image);
  mockCreate.mockReset();
  mockPush.mockReset();
  mockMove.mockReset();
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30000, gcTime: Infinity } },
  });
  await login();
});
afterEach(() => {
  act(() => {
    screen?.unmount();
  });
  queryClient.clear();
  client.clear();
  jest.restoreAllMocks();
});

test('선택 취소, 415, 초안 보존과 해제, 빈 메모 담기, 연타, 저장 뒤 응답 유실과 재시도', async () => {
  await mount();
  act(() => input().onChangeText('입력 중'));
  pick
    .mockResolvedValueOnce(null)
    .mockRejectedValueOnce(new ApiClientError('format', { kind: 'http', status: 415 }));
  await act(async () => control('사진 첨부').onPress());
  expect(images()).toBe(0);
  expect(input().value).toBe('입력 중');
  await act(async () => control('사진 첨부').onPress());
  expect(button('담기').disabled).toBe(true);
  act(() => button('담기').onPress());
  expect(mockCreate).not.toHaveBeenCalled();
  await act(async () => control('사진 첨부').onPress());
  act(() => button('사진 빼기').onPress());
  expect(input().value).toBe('입력 중');
  act(() => input().onChangeText(''));
  await act(async () => control('사진 첨부').onPress());
  const pause = deferred<void>();
  const real = mockApiClient.post;
  const post = jest.spyOn(mockApiClient, 'post').mockImplementationOnce(async (...args) => {
    await real(...args);
    await pause.promise;
    throw new ApiClientError('lost', { kind: 'network' });
  });
  const send = button('담기').onPress;
  act(() => {
    send();
    send();
  });
  expect(button('담기').loading).toBe(true);
  expect(post).toHaveBeenCalledTimes(1);
  const saved = (await taskApi.getInbox()).find((t) => t.hasImage)!;
  expect(saved.description).toBeNull();
  await act(async () => {
    pause.resolve();
    await flush();
  });
  expect(images()).toBe(1);
  expect(notice()).toBeFalsy();
  await act(async () => {
    button('재시도').onPress();
    await flush();
  });
  expect(messages().map((node) => node.props.children)).toEqual(['사진을 기록함에 담았어요.']);
  expect(post).toHaveBeenCalledTimes(2);
  const keys = post.mock.calls.map(([, , o]) => o?.idempotencyKey);
  expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
  expect(keys[0] === keys[1]).toBe(true);
  expect(JSON.stringify(post.mock.calls[0][1]) === JSON.stringify(post.mock.calls[1][1])).toBe(
    true,
  );
  expect((await taskApi.getInbox()).filter((t) => t.id === saved.id)).toHaveLength(1);
  expect(images()).toBe(0);
  expect(mockCreate).not.toHaveBeenCalled();
  expect(client.getMutationCache().getAll()).toHaveLength(0);
});

test('원문 256단위 차단, 255단위 실패 후 수정 및 명시적인 새 요청은 키 분리', async () => {
  await mount();
  await act(async () => control('사진 첨부').onPress());
  const post = jest.spyOn(mockApiClient, 'post');
  const raw = '  ' + '📷'.repeat(126) + ' ';
  act(() => input().onChangeText(raw + ' '));
  act(() => button('담기').onPress());
  expect(input().invalid).toBe(true);
  expect(input().value.length).toBe(256);
  expect(post).not.toHaveBeenCalled();
  for (const [code, text] of [
    [503, raw],
    [409, '수정'],
  ] as const) {
    post.mockRejectedValueOnce(new ApiClientError('retry', { kind: 'http', status: code }));
    act(() => input().onChangeText(text));
    await act(async () => button('담기').onPress());
    expect(images()).toBe(1);
  }
  await act(async () => button('새로 담기').onPress());
  expect((post.mock.calls[0][1] as { note: string }).note === raw).toBe(true);
  expect(new Set(post.mock.calls.map(([, , o]) => o?.idempotencyKey)).size).toBe(3);
  expect(mockCreate).not.toHaveBeenCalled();
});

test('늦은 선택과 변경 전 초안을 버리고 게스트에게 첨부를 숨긴다', async () => {
  await mount();
  const pending = deferred<typeof image>();
  pick.mockReturnValueOnce(pending.promise);
  act(() => input().onChangeText('임시 메모'));
  act(() => control('사진 첨부').onPress());
  expect(control('기록함 닫기').disabled).toBe(true);
  await act(async () => {
    await login();
    pending.resolve(image);
  });
  expect(images()).toBe(0);
  expect(input().value).toBe('');
  await act(async () => {
    const current = await login();
    await saveSession(getSession(), {
      ...current,
      user: { ...current.user, accountType: 'GUEST' },
    });
  });
  expect(screen.root.findAllByProps({ accessibilityLabel: '사진 첨부' })).toHaveLength(0);
  expect(input().value).toBe('');
});

test('두 번째 세션의 따뜻한 캐시도 재진입 때 갱신하고 선택기 없이 단건만 한 번 읽는다', async () => {
  const created = await saveInboxPhoto(
    getSession(),
    '66d38cb8-0711-4122-b5ab-06bfa613c7ac',
    image.imageBase64,
    '재발견',
    new AbortController().signal,
  );
  const a1 = getSession();
  await authApi.logout();
  await login();
  expect(getSession()).not.toBe(a1);
  client.setQueryData(taskQueryKeys.inbox(), []);
  const get = jest.spyOn(mockApiClient, 'get');
  const reads = () => get.mock.calls.filter(([path]) => path.endsWith('/image')).length;
  await mount();
  expect(control('캡처한 이미지, 재발견 상세 보기')).toBeDefined();
  expect(reads()).toBe(0);
  mockFocused = false;
  act(() => screen.update(sheet()));
  mockFocused = true;
  await act(async () => {
    screen.update(sheet());
  });
  await act(flush);
  expect(get.mock.calls.filter(([path]) => path.endsWith('/inbox'))).toHaveLength(2);
  expect(reads()).toBe(0);
  client.setQueryData(taskQueryKeys.detail(created.id), await taskApi.get(created.id));
  await act(async () => screen.update(detail(created.id)));
  expect(reads()).toBe(1);
  expect(images()).toBe(1);
  expect(control('저장한 사진').cachePolicy).toBe('none');
  expect(
    JSON.stringify(
      client
        .getQueryCache()
        .getAll()
        .map((q) => q.state.data),
    ).includes(image.imageBase64),
  ).toBe(false);
  expect(pick).not.toHaveBeenCalled();
  mockFocused = false;
  act(() => screen.update(detail(created.id)));
  expect(images()).toBe(0);
});

test('상세 404 후 목록 갱신, GET만 재시도하고 삭제 뒤 늦은 읽기를 버린다', async () => {
  const id = 991;
  client.setQueryData(taskQueryKeys.detail(id), { id, hasImage: true });
  const post = jest.spyOn(mockApiClient, 'post');
  const pause = deferred<unknown>();
  const get = jest
    .spyOn(mockApiClient, 'get')
    .mockRejectedValueOnce(new ApiClientError('missing', { kind: 'http', status: 404 }))
    .mockReturnValueOnce(pause.promise);
  await act(async () => {
    screen = create(detail(id));
  });
  expect(client.getQueryState(taskQueryKeys.detail(id))?.isInvalidated).toBe(true);
  act(() => button('사진 다시 불러오기').onPress());
  client.removeQueries({ queryKey: taskQueryKeys.detail(id) });
  await act(async () => pause.resolve({ ...image, taskId: id }));
  expect(images()).toBe(0);
  expect(get).toHaveBeenCalledTimes(2);
  expect(post).not.toHaveBeenCalled();
});

test('로그아웃 시 활성 상세와 조회·변경 캐시를 폐기한다', async () => {
  const task =
    (await taskApi.getInbox()).find((t) => t.hasImage) ??
    (await saveInboxPhoto(
      getSession(),
      '32aa6ee7-0da7-4b50-85c6-8b03e28d9407',
      image.imageBase64,
      '',
      new AbortController().signal,
    ));
  queryClient.setQueryData(taskQueryKeys.detail(task.id), task);
  queryClient.getMutationCache().build(queryClient, { mutationKey: ['test'], gcTime: Infinity });
  await act(async () => {
    screen = create(
      <QueryProvider>
        <TaskPhotoView taskId={task.id} />
      </QueryProvider>,
    );
  });
  expect(images()).toBe(1);
  await act(async () => {
    await authApi.logout();
  });
  expect(images()).toBe(0);
  expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  expect(queryClient.getMutationCache().getAll()).toHaveLength(0);
});

const notice = () => screen.root.findByType(DetailSheet).props.notice;
const messages = () => screen.root.findAllByProps({ accessibilityLiveRegion: 'polite' });

test('사진 저장과 이미 처리한 응답은 스크롤 밖 고정 영역에 한 번만 알리고 다음 입력 때 지운다', async () => {
  await mount();
  for (const [status, message] of [
    ['INBOX', '사진을 기록함에 담았어요.'],
    ['DONE', '이미 저장된 사진을 확인했어요.'],
  ] as const) {
    await act(async () => control('사진 첨부').onPress());
    jest
      .spyOn(mockApiClient, 'post')
      .mockResolvedValueOnce({ id: 124, hasImage: true, title: '캡처한 이미지', status });
    await act(async () => button('담기').onPress());
    expect(notice()).toBeTruthy();
    expect(messages()[0].props.children).toBe(message);
    expect(messages()).toHaveLength(1);
    expect(images()).toBe(0);
    act(() => input().onChangeText('다음 메모'));
    expect(messages()).toHaveLength(0);
  }
});

test.each([
  ['같은 분', '12:34:02', '12:34:37', null, null],
  ['같은 초', '12:34:02', '12:34:02', null, null],
  ['시각 누락', null, null, null, null],
  ['같은 메모', '12:34:02', '12:34:02', '전시', '전시'],
  ['긴 공통 앞부분', '12:34:02', '12:34:03', '공통'.repeat(100) + '가', '공통'.repeat(100) + '나'],
])(
  '%s 사진의 보이는 단서가 두 동작과 일치하고 재진입·재정렬·한 건 제거에 뒤바뀌지 않는다',
  async (_, first, second, left, right) => {
    const base = (await taskApi.getInbox())[0];
    const photos = [first, second].map((clock, i) => ({
      ...base,
      hasImage: true,
      id: 892031 + i,
      title: '캡처한 이미지',
      description: i ? right : left,
      createdAt: clock ? '2026-12-30T' + clock : undefined,
    })) as (typeof base)[];
    const list = jest.spyOn(taskApi, 'getInbox').mockResolvedValue(photos);
    const get = jest.spyOn(mockApiClient, 'get');
    await mount();
    const rows = () =>
      screen.root
        .findAll(
          (row) => row.props.accessibilityLabel?.endsWith('상세 보기') && !!row.props.onPress,
          { deep: false },
        )
        .map((row) => {
          const title = row.props.accessibilityLabel as string;
          const texts = row
            .findAllByType('AppText' as never)
            .filter((n) => !n.props.numberOfLines)
            .map((n) => n.props.children as string);
          const cue = texts.at(-1)!;
          expect(cue).not.toContain('89203');
          expect(cue.length).toBeLessThan(32);
          expect(title).toContain(cue);
          const move = control(title.replace(' 상세 보기', ', 오늘 할 일에 추가'));
          expect(move.accessibilityLabel).toContain(cue);
          return { cue, move, open: row.props.onPress };
        });
    const before = rows().map((x) => x.cue);
    expect(before).not.toContain('캡처한 이미지');
    expect(new Set(before).size).toBe(2);
    mockFocused = false;
    act(() => screen.update(sheet()));
    list.mockResolvedValue([...photos].reverse());
    mockFocused = true;
    await act(async () => screen.update(sheet()));
    await act(flush);
    const again = rows();
    expect(again.map((x) => x.cue)).toEqual([...before].reverse());
    act(() => again[0].open());
    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({ params: { taskId: String(photos[1].id) } }),
    );
    act(() => again[1].move.onPress());
    expect(mockMove).toHaveBeenCalledTimes(1);
    expect(mockMove).toHaveBeenCalledWith(photos[0].id, expect.anything());
    await act(async () => {
      client.setQueryData(taskQueryKeys.inbox(), [photos[1]]);
      await flush();
    });
    expect(rows().map((x) => x.cue)).toEqual([before[1]]);
    await act(async () => {
      client.setQueryData(taskQueryKeys.inbox(), []);
      await flush();
    });
    expect(rows()).toHaveLength(0);
    expect(get.mock.calls.some(([path]) => path.endsWith('/image'))).toBe(false);
  },
);
