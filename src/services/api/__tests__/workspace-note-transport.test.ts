import { request, supportsIdempotency } from '../api-client';
import {
  resetAuthTokenStoreForTesting,
  setAuthAccountType,
  setSessionCredential,
} from '../auth-token-store';

jest.mock('@/config', () => ({
  env: { apiMode: 'real', apiUrl: 'https://api.example.test' },
  requireApiUrl: () => 'https://api.example.test',
}));
const path = '/api/v1/workspaces/10/notes';
beforeEach(() => resetAuthTokenStoreForTesting());
afterEach(() => resetAuthTokenStoreForTesting());
test.each(['POST', 'PUT', 'PATCH', 'DELETE'] as const)(
  'request-local skip prevents refresh or replay for note %s even with expired credentials',
  async (method) => {
    await setAuthAccountType('REGISTERED');
    await setSessionCredential({
      accessToken: 'fixture-expired',
      accessTokenExpiresAt: '2000-01-01T00:00:00',
      refreshToken: 'fixture-refresh',
      refreshTokenExpiresAt: '2099-01-01T00:00:00',
    });
    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () =>
        JSON.stringify({
          status: 'fail',
          data: null,
          error: { code: 11002, message: '인증 필요' },
        }),
    });
    globalThis.fetch = fetchMock;
    await expect(
      request(path, {
        method,
        skipAuthRefresh: true,
        body: method === 'DELETE' ? undefined : { title: '원문' },
      }),
    ).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.test' + path);
  },
);
test('non-idempotent note POST times out once and carries no idempotency key', async () => {
  const fetchMock = jest
    .fn()
    .mockImplementation(
      (_url: string, options: RequestInit) =>
        new Promise((_resolve, reject) =>
          options.signal?.addEventListener('abort', () => reject(new Error('timeout'))),
        ),
    );
  globalThis.fetch = fetchMock;
  await expect(
    request(path, {
      method: 'POST',
      body: { title: '한 번' },
      skipAuthRefresh: true,
      timeoutMs: 1,
    }),
  ).rejects.toMatchObject({ kind: 'timeout' });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(new Headers(fetchMock.mock.calls[0][1].headers).has('Idempotency-Key')).toBe(false);
  expect(supportsIdempotency(path)).toBe(false);
  expect(supportsIdempotency('/api/v1/tasks')).toBe(true);
});
