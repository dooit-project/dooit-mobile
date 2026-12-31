import type {
  AuthenticatedUserResponse,
  LoginRequest,
  PasswordResetConfirmRequest,
  PasswordResetRequest,
  PasswordResetRequestResponse,
  PasswordResetVerifyRequest,
  PasswordResetVerifyResponse,
  RegisterRequest,
  TokenResponse,
  UserResponse,
} from '@/types';

import { apiClient } from './api-client';
import { getRefreshToken } from './auth-token-store';
import {
  bindSession,
  captureSession,
  changeSession,
  clearSession,
  saveSession,
} from './auth-session';

const AUTH_PATH = '/api/v1/auth';

export function isTokenResponse(response: UserResponse | TokenResponse): response is TokenResponse {
  return 'accessToken' in response;
}

export const authApi = {
  async guest(signal?: AbortSignal) {
    const session = captureSession();
    const response = await apiClient.post<TokenResponse>(`${AUTH_PATH}/guest`, undefined, {
      signal,
    });
    await saveSession(session, response);
    return response;
  },

  async refreshGuest(signal?: AbortSignal) {
    const session = captureSession();
    const refreshToken = getRefreshToken();
    const response = await apiClient.post<TokenResponse>(
      `${AUTH_PATH}/guest/refresh`,
      refreshToken ? { refreshToken } : undefined,
      { signal },
    );
    await saveSession(session, response, true);
    return response;
  },

  async register(request: RegisterRequest, signal?: AbortSignal) {
    const session = captureSession();
    const response = await apiClient.post<UserResponse | TokenResponse>(
      `${AUTH_PATH}/register`,
      request,
      { signal },
    );
    if (isTokenResponse(response)) {
      await saveSession(session, response);
    }
    return response;
  },

  async login(request: LoginRequest, signal?: AbortSignal) {
    const session = captureSession();
    const response = await apiClient.post<TokenResponse>(`${AUTH_PATH}/login`, request, { signal });
    await saveSession(session, response);
    return response;
  },

  async me(signal?: AbortSignal) {
    const session = captureSession();
    const user = await apiClient.get<AuthenticatedUserResponse>(`${AUTH_PATH}/me`, { signal });
    bindSession(session, user);
    return user;
  },

  requestPasswordReset(request: PasswordResetRequest, signal?: AbortSignal) {
    return apiClient.post<PasswordResetRequestResponse>(
      `${AUTH_PATH}/password-reset/request`,
      request,
      {
        signal,
      },
    );
  },

  verifyPasswordResetToken(request: PasswordResetVerifyRequest, signal?: AbortSignal) {
    return apiClient.post<PasswordResetVerifyResponse>(
      `${AUTH_PATH}/password-reset/verify`,
      request,
      {
        signal,
      },
    );
  },

  confirmPasswordReset(request: PasswordResetConfirmRequest, signal?: AbortSignal) {
    return apiClient.post<null>(`${AUTH_PATH}/password-reset/confirm`, request, { signal });
  },

  async logout(signal?: AbortSignal) {
    const session = changeSession(true);
    const refreshToken = getRefreshToken();
    try {
      await apiClient.post<null>(
        `${AUTH_PATH}/logout`,
        refreshToken ? { refreshToken } : undefined,
        { signal },
      );
    } finally {
      await clearSession(session);
    }
  },

  async logoutToGuest(signal?: AbortSignal) {
    await this.logout(signal);
    return this.guest(signal);
  },
};
