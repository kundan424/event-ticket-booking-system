import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from './App';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from './api/client';
import { AuthProvider } from './context/AuthContext';

describe('App routing', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('redirects unauthenticated users from / to login page', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(
      screen.getByRole('heading', { name: /sign in/i }),
    ).toBeInTheDocument();
  });

  it('shows authenticated workspace and logout button when user is signed in', () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'valid-jwt');
    localStorage.setItem(
      AUTH_USER_KEY,
      JSON.stringify({
        id: 'u1',
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'USER',
      }),
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByText(/jane doe/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument();
  });
});
