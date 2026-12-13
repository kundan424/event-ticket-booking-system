import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as eventsApi from './api/events';
import { AppRoutes } from './App';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from './api/client';
import { AuthProvider } from './context/AuthContext';

vi.mock('./api/events');

describe('App routing', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(eventsApi.getUpcomingEvents).mockResolvedValue([]);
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

  it('shows authenticated workspace and logout button when user is signed in', async () => {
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
    await waitFor(() => {
      expect(eventsApi.getUpcomingEvents).toHaveBeenCalled();
    });
  });
});
