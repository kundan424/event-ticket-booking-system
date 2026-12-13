import { beforeEach, describe, expect, it } from 'vitest';
import { apiClient, AUTH_TOKEN_KEY, extractErrorMessage } from './client';

describe('apiClient', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('attaches Bearer token from localStorage when present', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-token-123');

    const handlers = (
      apiClient.interceptors.request as unknown as {
        handlers: Array<{
          fulfilled: (config: { headers: Record<string, string> }) => {
            headers: Record<string, string>;
          };
        }>;
      }
    ).handlers;

    const config = handlers[0].fulfilled({ headers: {} });
    expect(config.headers.Authorization).toBe('Bearer jwt-token-123');
  });

  it('does not attach Authorization header when no token is stored', () => {
    const handlers = (
      apiClient.interceptors.request as unknown as {
        handlers: Array<{
          fulfilled: (config: { headers: Record<string, string> }) => {
            headers: Record<string, string>;
          };
        }>;
      }
    ).handlers;

    const config = handlers[0].fulfilled({ headers: {} });
    expect(config.headers.Authorization).toBeUndefined();
  });

  it('extracts readable messages from NestJS string, array, and fallback errors', () => {
    expect(
      extractErrorMessage({
        isAxiosError: true,
        response: { data: { message: 'Invalid email or password' } },
      }),
    ).toBe('Invalid email or password');

    expect(
      extractErrorMessage({
        isAxiosError: true,
        response: {
          data: { message: ['Name is required', 'Password too short'] },
        },
      }),
    ).toBe('Name is required, Password too short');

    expect(extractErrorMessage(new Error('Network down'))).toBe(
      'Network down',
    );
  });
});
