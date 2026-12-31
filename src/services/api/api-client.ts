import * as Crypto from 'expo-crypto';

import { env, requireApiUrl } from '@/config';
import type { TokenResponse } from '@/types';
import { parseApiLocalDateTime } from '@/utils';

import { ApiClientError, parseRetryAfterSeconds } from './api-error';
import {
  assertPhotoOwner,
  assertSession,
  captureSession,
  changeSession,
  clearSession,
  notifySessionExpired,
  saveSession,
  waitForCredentials,
  type AuthSession,
} from './auth-session';
import {
  getAccessToken,
  getAccessTokenExpiresAt,
  getAuthAccountType,
  getRefreshToken,
} from './auth-token-store';
import { mockApiClient } from './mock-api-client';

const DEFAULT_TIMEOUT_MS = 10_000;
const PROACTIVE_REFRESH_WINDOW_MS = 2 * 60 * 1_000;
const AUTH_PATH = '/api/v1/auth';
const IDEMPOTENT_CREATE_PATHS = [
  /^\/api\/v1\/auth\/guest$/,
  /^\/api\/v1\/tasks$/,
  /^\/api\/v1\/tasks\/\d+\/checklist-items$/,
  /^\/api\/v1\/tasks\/quick-capture$/,
  /^\/api\/v1\/task-templates$/,
  /^\/api\/v1\/task-templates\/\d+\/tasks$/,
  /^\/api\/v1\/dday-goals$/,
  /^\/api\/v1\/dday-goals\/\d+\/tasks$/,
  /^\/api\/v1\/workspaces$/,
  /^\/api\/v1\/workspaces\/\d+\/members$/,
  /^\/api\/v1\/workspaces\/\d+\/tasks$/,
  /^\/api\/v1\/workspaces\/\d+\/dday-goals$/,
];

type QueryValue = string | number | boolean | null | undefined;
type QueryParams = Record<string, QueryValue>;
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type ApiEnvelope<T> = {
  status: 'success' | 'fail';
  data?: T;
  error?: {
    code: number;
    message: string;
  };
  timestamp: string;
};

type ApiRequestOptions = Omit<RequestInit, 'body' | 'method'> & {
  method?: HttpMethod;
  query?: QueryParams;
  body?: unknown;
  timeoutMs?: number;
  skipAuthRefresh?: boolean;
  retriedAfterRefresh?: boolean;
  idempotencyKey?: string;
  retriedAfterTimeout?: boolean;
};

const refreshes = new WeakMap<AuthSession, Promise<TokenResponse>>();

function createIdempotencyKey() {
  return Crypto.randomUUID();
}

export function supportsIdempotency(path: string, method: HttpMethod = 'POST') {
  return method === 'POST' && IDEMPOTENT_CREATE_PATHS.some((pattern) => pattern.test(path));
}

function canRefreshRequest(path: string) {
  return ![
    `${AUTH_PATH}/guest`,
    `${AUTH_PATH}/guest/refresh`,
    `${AUTH_PATH}/refresh`,
    `${AUTH_PATH}/register`,
    `${AUTH_PATH}/login`,
    `${AUTH_PATH}/logout`,
  ].includes(path);
}

function shouldRefreshAccessToken(now = Date.now()) {
  const refreshToken = getRefreshToken();
  const expiresAt = getAccessTokenExpiresAt();
  if (!refreshToken || !expiresAt) {
    return false;
  }

  const expiration = parseApiLocalDateTime(expiresAt);
  return expiration ? expiration.getTime() - now <= PROACTIVE_REFRESH_WINDOW_MS : false;
}

async function refreshSession(session: AuthSession) {
  assertSession(session);
  const refreshPromise = refreshes.get(session);
  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new ApiClientError('세션을 갱신할 수 없습니다.', { kind: 'api' });
  }

  const path =
    getAuthAccountType() === 'GUEST' ? `${AUTH_PATH}/guest/refresh` : `${AUTH_PATH}/refresh`;
  const pending = request<TokenResponse>(path, {
    method: 'POST',
    body: { refreshToken },
    skipAuthRefresh: true,
  })
    .then(async (response) => {
      await saveSession(session, response, true);
      return response;
    })
    .finally(() => refreshes.delete(session));
  refreshes.set(session, pending);
  return pending;
}

function buildUrl(path: string, query?: QueryParams) {
  let baseUrl: string;

  try {
    baseUrl = requireApiUrl();
  } catch (error) {
    throw new ApiClientError(error instanceof Error ? error.message : 'API 주소를 확인해 주세요.', {
      kind: 'configuration',
      cause: error,
    });
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const search = new URLSearchParams();

  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      search.set(key, String(value));
    }
  });

  const queryString = search.toString();

  return `${baseUrl}${normalizedPath}${queryString ? `?${queryString}` : ''}`;
}

function isApiEnvelope(value: unknown): value is ApiEnvelope<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    (value.status === 'success' || value.status === 'fail')
  );
}

async function readBody(response: Response) {
  const text = await response.text();

  if (!text) {
    return { value: null, parseError: undefined };
  }

  try {
    return { value: JSON.parse(text) as unknown, parseError: undefined };
  } catch (error) {
    return { value: null, parseError: error };
  }
}

export async function request<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    query,
    body,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers: customHeaders,
    signal: externalSignal,
    skipAuthRefresh = false,
    retriedAfterRefresh = false,
    idempotencyKey: requestedIdempotencyKey,
    retriedAfterTimeout = false,
    ...requestOptions
  } = options;
  const session = captureSession();
  const sensitive = path.startsWith('/api/v1/tasks') || path.startsWith(AUTH_PATH);
  const photo = path === '/api/v1/tasks/inbox-image' || /^\/api\/v1\/tasks\/\d+\/image$/.test(path);
  const idempotencyKey =
    requestedIdempotencyKey ??
    (supportsIdempotency(path, method) ? createIdempotencyKey() : undefined);

  // Validate the destination before even a proactive refresh can send credentials.
  if (photo) {
    assertPhotoOwner(session);
    if (!buildUrl(path).startsWith('https://')) {
      throw new ApiClientError('사진 동기화 연결을 확인해 주세요.', { kind: 'configuration' });
    }
  }
  await waitForCredentials();
  assertSession(session, externalSignal);
  if (session.closing && canRefreshRequest(path)) {
    throw new ApiClientError('다시 로그인해 주세요.', { kind: 'cancelled' });
  }
  if (!skipAuthRefresh && canRefreshRequest(path) && shouldRefreshAccessToken()) {
    try {
      await refreshSession(session);
    } catch (error) {
      if (photo) throw error;
      // 네트워크 오류일 수 있으므로 기존 access token으로 원 요청을 계속한다.
    }
  }

  assertSession(session, externalSignal);
  const controller = new AbortController();
  const headers = new Headers(customHeaders);
  let timedOut = false;

  headers.set('Accept', 'application/json');
  if (idempotencyKey) {
    headers.set('Idempotency-Key', idempotencyKey);
  }
  const accessToken = getAccessToken();
  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const cancelFromExternalSignal = () => controller.abort();
  externalSignal?.addEventListener('abort', cancelFromExternalSignal, { once: true });
  session.controller.signal.addEventListener('abort', cancelFromExternalSignal, { once: true });

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    if (photo) assertPhotoOwner(session);
    const url = buildUrl(path, query);
    assertSession(session, externalSignal);
    const response = await fetch(url, {
      ...requestOptions,
      ...(photo || path.startsWith(AUTH_PATH)
        ? { cache: 'no-store' as const, redirect: 'error' as const }
        : {}),
      method,
      headers,
      signal: controller.signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const { value: responseBody, parseError } = await readBody(response);
    assertSession(session, externalSignal);
    const envelope = isApiEnvelope(responseBody) ? responseBody : null;

    if (!response.ok) {
      const isCredentialFailure = response.status === 401 && envelope?.error?.code === 11001;
      if (response.status === 401 && accessToken && !isCredentialFailure) {
        if (
          !skipAuthRefresh &&
          !retriedAfterRefresh &&
          canRefreshRequest(path) &&
          getRefreshToken()
        ) {
          try {
            if (accessToken === getAccessToken()) await refreshSession(session);
            assertSession(session, externalSignal);
            return request<T>(path, { ...options, idempotencyKey, retriedAfterRefresh: true });
          } catch (error) {
            // A failed connection does not prove that a refresh credential is invalid.
            if (photo && (!(error instanceof ApiClientError) || error.status !== 401)) throw error;
          }
        }

        assertSession(session, externalSignal);
        if (accessToken === getAccessToken() && path !== `${AUTH_PATH}/logout`) {
          const expired = changeSession(true);
          await clearSession(expired);
          assertSession(expired);
          notifySessionExpired();
        }
      }

      throw new ApiClientError(
        (photo ? undefined : envelope?.error?.message) ??
          `요청에 실패했습니다. (HTTP ${response.status})`,
        {
          kind: 'http',
          status: response.status,
          code: envelope?.error?.code,
          retryAfterSeconds: parseRetryAfterSeconds(response.headers?.get('Retry-After') ?? null),
        },
      );
    }

    if (parseError) {
      throw new ApiClientError('서버 응답을 읽을 수 없습니다.', {
        kind: 'invalid-response',
        status: response.status,
        cause: sensitive ? undefined : parseError,
      });
    }

    if (!envelope) {
      if (response.status === 204) {
        return null as T;
      }

      throw new ApiClientError('올바르지 않은 서버 응답입니다.', {
        kind: 'invalid-response',
        status: response.status,
      });
    }

    if (envelope.status !== 'success') {
      throw new ApiClientError(
        (photo ? undefined : envelope.error?.message) ?? '요청 처리에 실패했습니다.',
        {
          kind: 'api',
          status: response.status,
          code: envelope.error?.code,
        },
      );
    }

    return envelope.data as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    assertSession(session, externalSignal);
    if (timedOut) {
      if (idempotencyKey && !retriedAfterTimeout) {
        return request<T>(path, {
          ...options,
          idempotencyKey,
          retriedAfterTimeout: true,
        });
      }

      throw new ApiClientError('요청 시간이 초과되었습니다. 다시 시도해 주세요.', {
        kind: 'timeout',
        cause: sensitive ? undefined : error,
      });
    }

    throw new ApiClientError('서버에 연결할 수 없습니다. 네트워크를 확인해 주세요.', {
      kind: 'network',
      cause: sensitive ? undefined : error,
    });
  } finally {
    clearTimeout(timeoutId);
    session.controller.signal.removeEventListener('abort', cancelFromExternalSignal);
    externalSignal?.removeEventListener('abort', cancelFromExternalSignal);
  }
}

const realApiClient = {
  get<T>(path: string, options?: Omit<ApiRequestOptions, 'body' | 'method'>) {
    return request<T>(path, { ...options, method: 'GET' });
  },
  post<T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'body' | 'method'>) {
    return request<T>(path, { ...options, method: 'POST', body });
  },
  put<T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'body' | 'method'>) {
    return request<T>(path, { ...options, method: 'PUT', body });
  },
  patch<T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'body' | 'method'>) {
    return request<T>(path, { ...options, method: 'PATCH', body });
  },
  delete<T>(path: string, options?: Omit<ApiRequestOptions, 'body' | 'method'>) {
    return request<T>(path, { ...options, method: 'DELETE' });
  },
};

export const apiClient = env.apiMode === 'mock' ? mockApiClient : realApiClient;
