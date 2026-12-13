import { apiClient } from './client';
import type { AuthResponse, LoginPayload, RegisterPayload } from './types';

/**
 * Authenticates a user with email and password via POST /api/auth/login.
 */
export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
  return data;
}

/**
 * Registers a new user account via POST /api/auth/register.
 */
export async function registerUser(
  payload: RegisterPayload,
): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>(
    '/auth/register',
    payload,
  );
  return data;
}
