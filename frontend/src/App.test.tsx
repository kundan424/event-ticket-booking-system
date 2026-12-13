import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as eventsApi from './api/events';
import { AppRoutes } from './App';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from './api/client';
import { AuthProvider } from './context/AuthContext';

vi.mock('./api/events');

describe('App routing & Navbar', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(eventsApi.getUpcomingEvents).mockResolvedValue([]);
  });

  it('renders public LandingPage on / even when unauthenticated, and redirects /events to /login', () => {
    const { unmount } = render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(
      screen.getByRole('link', { name: /explore all events/i }),
    ).toBeInTheDocument();
    unmount();

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/events']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(
      screen.getByRole('heading', { name: /sign in/i }),
    ).toBeInTheDocument();
  });

  it('shows Navbar links and reveals Logout inside the round profile menu when clicked', async () => {
    const user = userEvent.setup();
    localStorage.setItem(AUTH_TOKEN_KEY, 'valid-jwt');
    localStorage.setItem(
      AUTH_USER_KEY,
      JSON.stringify({
        id: 'u1',
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'ADMIN',
      }),
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/events']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>,
    );

    const nav = within(
      screen.getByRole('navigation', { name: /primary navigation/i }),
    );
    expect(nav.getByRole('link', { name: /^home$/i })).toHaveAttribute(
      'href',
      '/',
    );
    expect(nav.getByRole('link', { name: /^events$/i })).toHaveAttribute(
      'href',
      '/events',
    );
    expect(nav.getByRole('link', { name: /^my bookings$/i })).toHaveAttribute(
      'href',
      '/my-bookings',
    );
    expect(nav.getByRole('link', { name: /^admin$/i })).toHaveAttribute(
      'href',
      '/admin',
    );

    await waitFor(() => {
      expect(eventsApi.getUpcomingEvents).toHaveBeenCalled();
    });

    // Logout should be hidden until the round SVG profile button is clicked
    expect(
      screen.queryByRole('button', { name: /logout/i }),
    ).not.toBeInTheDocument();

    const profileBtn = screen.getByRole('button', { name: /profile/i });
    expect(profileBtn.querySelector('svg')).not.toBeNull();
    await user.click(profileBtn);

    expect(screen.getByText(/jane doe/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument();
  });
});
