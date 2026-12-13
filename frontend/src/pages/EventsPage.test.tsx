import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as bookingsApi from '../api/bookings';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../api/client';
import * as eventsApi from '../api/events';
import type { EventItem } from '../api/types';
import { AuthProvider } from '../context/AuthContext';
import { EventsPage } from './EventsPage';

vi.mock('../api/events');
vi.mock('../api/bookings');

const futureDate = new Date(Date.now() + 7 * 86_400_000).toISOString();
const pastDate = new Date(Date.now() - 86_400_000).toISOString();

const sampleEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Indie Rock Night',
    venue: 'City Arena',
    category: 'concert',
    eventDate: futureDate,
    ticketPrice: 45,
    seatsAvailable: 12,
  },
  {
    id: 'evt-2',
    eventCode: 'CON-102',
    name: 'Sold Out Gala',
    venue: 'Grand Hall',
    category: 'concert',
    eventDate: futureDate,
    ticketPrice: 90,
    seatsAvailable: 0,
  },
  {
    id: 'evt-3',
    eventCode: 'PAST-103',
    name: 'Already Started Conf',
    venue: 'Tech Center',
    category: 'conference',
    eventDate: pastDate,
    ticketPrice: 50,
    seatsAvailable: 25,
  },
];

function renderEventsPage() {
  localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-token');
  localStorage.setItem(
    AUTH_USER_KEY,
    JSON.stringify({
      id: 'u1',
      name: 'Regular User',
      email: 'user@example.com',
      role: 'USER',
    }),
  );

  return render(
    <AuthProvider>
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('EventsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('loads upcoming events and disables Book button when sold out or already started', async () => {
    vi.mocked(eventsApi.fetchUpcomingEvents).mockResolvedValue(sampleEvents);

    renderEventsPage();

    expect(await screen.findByText('Indie Rock Night')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Gala')).toBeInTheDocument();
    expect(screen.getByText('Already Started Conf')).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', {
      name: /book|sold out|event started/i,
    });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();
  });

  it('searches events via GET /api/events/search when filter form is submitted', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.fetchUpcomingEvents).mockResolvedValue(sampleEvents);
    vi.mocked(eventsApi.searchEvents).mockResolvedValue([sampleEvents[0]]);

    renderEventsPage();
    await screen.findByText('Indie Rock Night');

    await user.type(screen.getByLabelText(/event name/i), 'Rock');
    await user.type(screen.getByLabelText(/min price/i), '30');
    await user.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() =>
      expect(eventsApi.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Rock',
          minPrice: '30',
        }),
      ),
    );
    expect(screen.queryByText('Sold Out Gala')).not.toBeInTheDocument();
  });

  it('opens booking modal, shows live total price, submits booking, and updates seats', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.fetchUpcomingEvents).mockResolvedValue([sampleEvents[0]]);
    vi.mocked(bookingsApi.bookEventTickets).mockResolvedValue({
      id: 'bk-1',
      userId: 'u1',
      eventId: 'evt-1',
      tickets: 3,
      totalPrice: 135,
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      event: { ...sampleEvents[0], seatsAvailable: 9 },
    });

    renderEventsPage();
    await screen.findByText('Indie Rock Night');

    await user.click(screen.getByRole('button', { name: /^book$/i }));

    const ticketInput = await screen.findByLabelText(/number of tickets/i);
    await user.clear(ticketInput);
    await user.type(ticketInput, '3');

    expect(screen.getByText(/\$135\.00/)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /confirm booking/i }),
    );

    await waitFor(() =>
      expect(bookingsApi.bookEventTickets).toHaveBeenCalledWith('evt-1', 3),
    );
    expect(await screen.findByText(/9 seats left/i)).toBeInTheDocument();
  });
});
