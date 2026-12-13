import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../api/client';
import { AuthProvider, useAuth } from './AuthContext';

vi.mock('../api/auth');

function AuthConsumer() {
  const { user, token, isAuthenticated, isAdmin, login, register, logout } =
    useAuth();

  return (
    <div>
      <span data-testid="authenticated">{String(isAuthenticated)}</span>
      <span data-testid="admin">{String(isAdmin)}</span>
      <span data-testid="email">{user?.email ?? 'none'}</span>
      <span data-testid="token">{token ?? 'none'}</span>
      <button
        type="button"
        onClick={() => void login({ email: 'a@b.com', password: 'secret123' })}
      >
        Do Login
      </button>
      <button
        type="button"
        onClick={() =>
          void register({
            name: 'Alice',
            email: 'alice@example.com',
            password: 'secret123',
          })
        }
      >
        Do Register
      </button>
      <button type="button" onClick={logout}>
        Do Logout
      </button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('hydrates valid user and token from localStorage and clears corrupt JSON', () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'saved-jwt');
    localStorage.setItem(
      AUTH_USER_KEY,
      JSON.stringify({
        id: '1',
        name: 'Admin',
        email: 'admin@example.com',
        role: 'ADMIN',
      }),
    );

    const { unmount } = render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    expect(screen.getByTestId('admin')).toHaveTextContent('true');
    expect(screen.getByTestId('email')).toHaveTextContent('admin@example.com');
    expect(screen.getByTestId('token')).toHaveTextContent('saved-jwt');
    unmount();

    localStorage.setItem(AUTH_TOKEN_KEY, 'stale');
    localStorage.setItem(AUTH_USER_KEY, '{invalid-json');
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(screen.getByTestId('email')).toHaveTextContent('none');
  });

  it('persists auth state on login and register, and clears on logout', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.loginUser).mockResolvedValue({
      accessToken: 'login-jwt',
      user: { id: 'u1', name: 'Bob', email: 'a@b.com', role: 'USER' },
    });
    vi.mocked(authApi.registerUser).mockResolvedValue({
      accessToken: 'reg-jwt',
      user: {
        id: 'u2',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER',
      },
    });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Do Login' }));
    await waitFor(() =>
      expect(screen.getByTestId('token')).toHaveTextContent('login-jwt'),
    );
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBe('login-jwt');

    await user.click(screen.getByRole('button', { name: 'Do Register' }));
    await waitFor(() =>
      expect(screen.getByTestId('email')).toHaveTextContent(
        'alice@example.com',
      ),
    );
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBe('reg-jwt');

    await user.click(screen.getByRole('button', { name: 'Do Logout' }));
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(AUTH_USER_KEY)).toBeNull();
  });
});
