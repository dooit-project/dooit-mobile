import type { AuthenticatedUserResponse, TokenResponse } from '@/types';
import { ApiClientError } from './api-error';
import {
  clearSessionCredential,
  getAccessToken,
  getAuthAccountType,
  setAuthAccountType,
  setAuthEmail,
  setSessionCredential,
} from './auth-token-store';

type SessionExpiredListener = () => void;

const sessionExpiredListeners = new Set<SessionExpiredListener>();

export function subscribeSessionExpired(listener: SessionExpiredListener) {
  sessionExpiredListeners.add(listener);

  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

export function notifySessionExpired() {
  sessionExpiredListeners.forEach((listener) => {
    listener();
  });
}

type Owner = Pick<AuthenticatedUserResponse, 'id' | 'accountType'>;

function newSession(generation: number) {
  return {
    generation,
    closing: false,
    controller: new AbortController(),
    owner: null as Owner | null,
  };
}
export type AuthSession = ReturnType<typeof newSession>;

let session = newSession(0);
let token: string | null | undefined;
let writes: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

export function subscribeSessionChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSession() {
  return session;
}

export function matchesOwner(expected: AuthSession, user: Owner) {
  return (
    isCurrentSession(expected) &&
    expected.owner?.id === user.id &&
    expected.owner.accountType === user.accountType
  );
}

export function isCurrentSession(expected: AuthSession) {
  return expected === session && (token === undefined || token === getAccessToken());
}

export function assertSession(expected: AuthSession, signal?: AbortSignal | null) {
  if (!isCurrentSession(expected) || signal?.aborted) {
    throw new ApiClientError('계정이 바뀌었거나 요청을 취소했어요.', { kind: 'cancelled' });
  }
}

export function assertPhotoOwner(expected: AuthSession) {
  assertSession(expected);
  if (!getAccessToken() || !expected.owner) {
    throw new ApiClientError('다시 로그인해 주세요.', { kind: 'http', status: 401 });
  }
  if (expected.owner.accountType !== 'REGISTERED' || getAuthAccountType() === 'GUEST') {
    throw new ApiClientError('등록 계정으로 로그인해 주세요.', { kind: 'http', status: 403 });
  }
}

// Logout, login (including the same account) and guest promotion retire every outstanding operation.
export function changeSession(closing = false) {
  const previous = session;
  session = newSession(previous.generation + 1);
  session.closing = closing;
  token = getAccessToken();
  previous.controller.abort();
  listeners.forEach((listener) => listener());
  return session;
}

export function captureSession() {
  if (token === undefined) token = getAccessToken();
  if (token !== getAccessToken()) changeSession();
  return session;
}

export function bindSession(expected: AuthSession, user: Owner) {
  assertSession(expected);
  if (expected.closing || (expected.owner && !matchesOwner(expected, user))) {
    throw new ApiClientError('계정 정보를 다시 확인해 주세요.', { kind: 'cancelled' });
  }
  expected.owner = { id: user.id, accountType: user.accountType };
}

// Serialize SecureStore operations across generations, even when an earlier write is still pending.
function writeCredentials(expected: AuthSession, operation: () => Promise<void>) {
  const result = writes.then(async () => {
    assertSession(expected);
    await operation();
    assertSession(expected);
  });
  writes = result.catch(() => undefined);
  return result;
}

export function waitForCredentials() {
  return writes;
}

export async function saveSession(expected: AuthSession, response: TokenResponse, refresh = false) {
  assertSession(expected);
  const target = refresh ? expected : changeSession();
  bindSession(target, response.user);
  await writeCredentials(target, async () => {
    token = response.accessToken;
    await setSessionCredential({
      accessToken: response.accessToken,
      accessTokenExpiresAt: response.expiresAt,
      refreshToken: response.refreshToken,
      refreshTokenExpiresAt: response.refreshExpiresAt,
    });
    assertSession(target);
    await setAuthAccountType(response.user.accountType);
    assertSession(target);
    await setAuthEmail(response.user.accountType === 'REGISTERED' ? response.user.email : null);
  });
}

export function clearSession(expected: AuthSession) {
  return writeCredentials(expected, async () => {
    token = null;
    await clearSessionCredential();
    expected.closing = false;
  });
}
