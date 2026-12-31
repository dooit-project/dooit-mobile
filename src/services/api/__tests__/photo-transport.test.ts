import { getTaskPhoto, saveInboxPhoto } from '@/features/tasks/task-photo-api';
import type { TokenResponse } from '@/types';
import { authApi } from '../auth-api';
import { captureSession, getSession, saveSession } from '../auth-session';
import { getAccessToken, getRefreshToken } from '../auth-token-store';

jest.mock('@/config', () => ({
  env: { apiMode: 'real' },
  requireApiUrl: () => mockApiUrl,
}));

let mockApiUrl = 'https://api.example.test';
const png =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGN42GQDAAPnAaCXHCC7AAAAAElFTkSuQmCC';
const key = '35d06548-cdf7-45b4-90a1-b5cc9d2ef2a4';
const note = '  ' + '📷'.repeat(126) + ' ';
const task = { id: 8, status: 'INBOX', title: '캡처한 이미지', hasImage: true };
const image = { taskId: 8, mediaType: 'image/png', imageBase64: png };
const response = (data: unknown, status = 200) => ({
  ok: status < 400,
  status,
  text: async () =>
    JSON.stringify(
      status < 400
        ? { status: 'success', data }
        : { status: 'fail', error: { code: 11002, message: 'untrusted' } },
    ),
});
function credentials(id: number, version: string, expired = false) {
  return {
    user: { id, accountType: 'REGISTERED' },
    accessToken: version,
    refreshToken: version + '-refresh',
    expiresAt: expired ? '2020-01-01T10:00:00' : '2099-01-01T10:00:00',
    refreshExpiresAt: '2099-02-01T10:00:00',
  } as TokenResponse;
}
async function start(id = 1, version = 'first', expired = false) {
  await saveSession(captureSession(), credentials(id, version, expired));
  return getSession();
}
function deferred<T>() {
  let resolve!: (result: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
function upload(session = getSession()) {
  return saveInboxPhoto(session, key, png, note, new AbortController().signal);
}
let fetchMock: jest.Mock;
beforeEach(() => {
  fetchMock = jest.fn();
  globalThis.fetch = fetchMock;
});

test('첫 전송 직전 같은 사용자 재로그인과 게스트 승격은 이전 세대를 폐기한다', async () => {
  const old = await start();
  const guest = {
    ...credentials(1, 'guest'),
    user: { ...credentials(1, 'guest').user, accountType: 'GUEST' as const },
  };
  await saveSession(old, guest);
  const pending = getSession();
  await expect(upload(pending)).rejects.toMatchObject({ status: 403 });
  await start(1, 'promoted');
  await expect(upload(old)).rejects.toMatchObject({ kind: 'cancelled' });
  await expect(upload(pending)).rejects.toMatchObject({ kind: 'cancelled' });
  expect(fetchMock).not.toHaveBeenCalled();
});

test.each([true, false])(
  '계정 전환 중 이전 계정 갱신이 요청 재개나 새 자격 교체를 하지 않는다 · 선제 갱신 %s',
  async (proactive) => {
    const old = await start(1, 'A', proactive);
    const pause = deferred<ReturnType<typeof response>>();
    const refreshing = deferred<void>();
    if (!proactive) fetchMock.mockResolvedValueOnce(response(null, 401));
    fetchMock.mockImplementationOnce(() => {
      refreshing.resolve();
      return pause.promise;
    });
    const saving = upload(old);
    await refreshing.promise;
    const second = await start(2, 'B', true);
    fetchMock
      .mockResolvedValueOnce(response(credentials(2, 'B2')))
      .mockResolvedValueOnce(response(image));
    await expect(getTaskPhoto(second, 8, new AbortController().signal)).resolves.toMatchObject({
      taskId: 8,
    });
    pause.resolve(response(credentials(1, 'late')));
    await expect(saving).rejects.toMatchObject({ kind: 'cancelled' });
    expect(getAccessToken() === 'B2' && getRefreshToken() === 'B2-refresh').toBe(true);
    expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('inbox-image')).length).toBe(
      proactive ? 0 : 1,
    );
  },
);

test('401과 시간초과 뒤에도 헤더와 원문을 고정한다', async () => {
  await start();
  fetchMock
    .mockResolvedValueOnce(response(null, 401))
    .mockResolvedValueOnce(response(credentials(1, 'rotated')))
    .mockImplementationOnce(
      (_url, init) =>
        new Promise((_resolve, reject) =>
          init.signal.addEventListener('abort', () => reject(new Error())),
        ),
    )
    .mockResolvedValueOnce(response(task, 201));
  jest.useFakeTimers();
  try {
    const saving = upload();
    await jest.advanceTimersByTimeAsync(10001);
    await expect(saving).resolves.toMatchObject({ id: 8 });
    const uploads = fetchMock.mock.calls.filter(([url]) =>
      url.endsWith('/api/v1/tasks/inbox-image'),
    );
    expect(uploads).toHaveLength(3);
    for (const [, options] of uploads) {
      expect(options.headers.get('Idempotency-Key') === key).toBe(true);
      expect(options.body === JSON.stringify({ imageBase64: png, note })).toBe(true);
      expect(options.redirect).toBe('error');
      expect(options.cache).toBe('no-store');
    }
    expect(uploads[2][1].headers.get('Authorization') === 'Bearer rotated').toBe(true);
  } finally {
    jest.useRealTimers();
  }
});

test.each([200, 401])('늦은 사진 응답 %i는 새 계정에 도달하지 않는다', async (status) => {
  const a = await start();
  const gate = deferred<ReturnType<typeof response>>();
  const started = deferred<void>();
  fetchMock.mockImplementationOnce(() => {
    started.resolve();
    return gate.promise;
  });
  const reading = getTaskPhoto(a, 8, new AbortController().signal);
  await started.promise;
  await start(2, 'B');
  expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
  gate.resolve(response(image, status));
  await expect(reading).rejects.toMatchObject({ kind: 'cancelled' });
  expect(getAccessToken() === 'B').toBe(true);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('송신 중 로그아웃은 응답 전부터 세대를 폐기하며 실패해도 기존 자격을 지운다', async () => {
  const a = await start();
  fetchMock.mockRejectedValue(new Error('transport'));
  const logout = authApi.logout();
  await expect(upload(a)).rejects.toMatchObject({ kind: 'cancelled' });
  await expect(logout).rejects.toMatchObject({ kind: 'network' });
  expect(getAccessToken()).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('응답 ID·매체·유실된 성공 본문과 프록시 413 오류를 구분하고 외부 본문을 버린다', async () => {
  const a = await start();
  for (const wrong of [
    { ...image, taskId: 9 },
    { ...image, mediaType: 'image/jpeg' },
  ]) {
    fetchMock.mockResolvedValueOnce(response(wrong));
    await expect(getTaskPhoto(a, 8, new AbortController().signal)).rejects.toMatchObject({
      kind: 'invalid-response',
    });
  }
  fetchMock
    .mockResolvedValueOnce(response({ id: 8 }, 201))
    .mockResolvedValueOnce({ ok: false, status: 413, text: async () => '<html>untrusted</html>' })
    .mockResolvedValueOnce(response(null, 403));
  await expect(upload()).rejects.toMatchObject({ kind: 'invalid-response' });
  await expect(upload()).rejects.toMatchObject({ status: 413, cause: undefined });
  await expect(upload()).rejects.not.toThrow('untrusted');
  expect(getAccessToken() !== null).toBe(true);
});

test('사진 요청의 인증 갱신 전에도 평문 전송을 막는다', async () => {
  const active = await start(1, 'temporary', true);
  mockApiUrl = 'http://api.example.test';
  try {
    await expect(upload(active)).rejects.toMatchObject({ kind: 'configuration' });
    expect(fetchMock).not.toHaveBeenCalled();
  } finally {
    mockApiUrl = 'https://api.example.test';
  }
});
test('갱신이 다른 주체를 반환해도 새 사용자로 재전송하지 않는다', async () => {
  const active = await start(1, 'original', true);
  fetchMock.mockResolvedValueOnce(response(credentials(2, 'other')));
  await expect(upload(active)).rejects.toMatchObject({ kind: 'cancelled' });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(getAccessToken() === 'original').toBe(true);
});
