import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../api/client';
import * as eventsApi from '../api/events';
import type { EventItem } from '../api/types';
import { AuthProvider } from '../context/AuthContext';
import { LandingPage } from './LandingPage';

vi.mock('../api/events');

const makeEvent = (index: number, future = true): EventItem => ({
  id: `evt-${index}`,
  eventCode: `EVT-${index}`,
  name: `Featured Event ${index}`,
  venue: `Hall ${index}`,
  category: 'concert',
  eventDate: new Date(
    Date.now() + (future ? index * 86_400_000 : -86_400_000),
  ).toISOString(),
  ticketPrice: 40 + index,
  seatsAvailable: 20,
});

function renderLanding(initialPath = '/') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/events" element={<div>Full Events Catalog</div>} />
          <Route path="/register" element={<div>Register Page</div>} />
          <Route path="/my-bookings" element={<div>My Bookings Page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('LandingPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders hero CTAs, category quick links, and 3-step How It Works strip', async () => {
    vi.mocked(eventsApi.getUpcomingEvents).mockResolvedValue([]);
    renderLanding();

    expect(
      screen.getByRole('link', { name: /explore all events/i }),
    ).toHaveAttribute('href', '/events');
    expect(screen.getByRole('link', { name: /sign up/i })).toHaveAttribute(
      'href',
      '/register',
    );

    expect(screen.getByRole('link', { name: /concert/i })).toHaveAttribute(
      'href',
      '/events?category=concert',
    );
    expect(screen.getByRole('link', { name: /conference/i })).toHaveAttribute(
      'href',
      '/events?category=conference',
    );
    expect(screen.getByRole('link', { name: /sports/i })).toHaveAttribute(
      'href',
      '/events?category=sports',
    );
    expect(screen.getByRole('link', { name: /theatre/i })).toHaveAttribute(
      'href',
      '/events?category=theatre',
    );

    expect(screen.getByText(/browse & filter/i)).toBeInTheDocument();
    expect(screen.getByText(/reserve instantly/i)).toBeInTheDocument();
    expect(screen.getByText(/manage anytime/i)).toBeInTheDocument();
  });

  it('shows My Bookings as secondary hero CTA when user is logged in', async () => {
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
    vi.mocked(eventsApi.getUpcomingEvents).mockResolvedValue([]);

    renderLanding();

    expect(
      await screen.findByRole('link', { name: /my bookings/i }),
    ).toHaveAttribute('href', '/my-bookings');
  });

  it('renders at most 3 upcoming events on / and navigates to /events when clicking See All Events', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.getUpcomingEvents).mockResolvedValue([
      makeEvent(0, false),
      makeEvent(1),
      makeEvent(2),
      makeEvent(3),
      makeEvent(4),
      makeEvent(5),
    ]);

    renderLanding();

    expect(await screen.findByText('Featured Event 1')).toBeInTheDocument();
    expect(screen.getByText('Featured Event 2')).toBeInTheDocument();
    expect(screen.getByText('Featured Event 3')).toBeInTheDocument();
    expect(screen.queryByText('Featured Event 4')).not.toBeInTheDocument();
    expect(screen.queryByText('Featured Event 0')).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /see all events/i }));
    await waitFor(() => {
      expect(screen.getByText('Full Events Catalog')).toBeInTheDocument();
    });
  });
});
