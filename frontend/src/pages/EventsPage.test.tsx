import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as bookingsApi from '../api/bookings';
import * as eventsApi from '../api/events';
import type { EventItem } from '../api/types';
import { EventsPage } from './EventsPage';

vi.mock('../api/events');
vi.mock('../api/bookings');

const upcomingEvent: EventItem = {
  id: 'evt-up',
  eventCode: 'CONF-201',
  name: 'TypeScript Conf',
  venue: 'Metro Hall',
  category: 'conference',
  eventDate: new Date(Date.now() + 86_400_000).toISOString(),
  ticketPrice: 120,
  seatsAvailable: 15,
};

const soldOutEvent: EventItem = {
  id: 'evt-sold',
  eventCode: 'CON-202',
  name: 'Sold Out Show',
  venue: 'Club Zero',
  category: 'concert',
  eventDate: new Date(Date.now() + 172_800_000).toISOString(),
  ticketPrice: 50,
  seatsAvailable: 0,
};

const pastEvent: EventItem = {
  id: 'evt-past',
  eventCode: 'PAST-203',
  name: 'Already Started Show',
  venue: 'Old Stage',
  category: 'theatre',
  eventDate: new Date(Date.now() - 60_000).toISOString(),
  ticketPrice: 35,
  seatsAvailable: 12,
};

describe('EventsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and displays upcoming event details including code, venue, category, price, and seats', async () => {
    vi.mocked(eventsApi.getUpcomingEvents).mockResolvedValue([upcomingEvent]);

    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('TypeScript Conf')).toBeInTheDocument();
    expect(screen.getByText(/CONF-201/)).toBeInTheDocument();
    expect(screen.getByText(/Metro Hall/)).toBeInTheDocument();
    expect(screen.getByText(/conference/i)).toBeInTheDocument();
    expect(screen.getByText(/\$120\.00/)).toBeInTheDocument();
    expect(screen.getByText(/15 seats left/i)).toBeInTheDocument();
  });

  it('disables Book button when seatsAvailable is 0 or eventDate is in the past', async () => {
    vi.mocked(eventsApi.getUpcomingEvents).mockResolvedValue([
      upcomingEvent,
      soldOutEvent,
      pastEvent,
    ]);

    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>,
    );

    await screen.findByText('TypeScript Conf');
    const bookButtons = screen.getAllByRole('button', {
      name: /book|sold out|started/i,
    });

    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();
  });

  it('calls GET /api/events/search with filter values and resets back to upcoming events', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.getUpcomingEvents).mockResolvedValue([
      upcomingEvent,
      soldOutEvent,
    ]);
    vi.mocked(eventsApi.searchEvents).mockResolvedValue([soldOutEvent]);

    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>,
    );

    await screen.findByText('TypeScript Conf');

    await user.type(screen.getByLabelText(/event name/i), 'Sold');
    await user.type(screen.getByLabelText(/venue/i), 'Club');
    await user.type(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/min price/i), '30');
    await user.type(screen.getByLabelText(/max price/i), '80');
    await user.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(eventsApi.searchEvents).toHaveBeenCalledWith({
        name: 'Sold',
        venue: 'Club',
        category: 'concert',
        startDate: '',
        endDate: '',
        minPrice: '30',
        maxPrice: '80',
      });
    });

    expect(screen.queryByText('TypeScript Conf')).not.toBeInTheDocument();
    expect(screen.getByText('Sold Out Show')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset/i }));
    await waitFor(() => {
      expect(eventsApi.getUpcomingEvents).toHaveBeenCalledTimes(2);
    });
  });

  it('opens BookingModal when clicking Book and updates seatsAvailable after booking', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.getUpcomingEvents).mockResolvedValue([upcomingEvent]);
    vi.mocked(bookingsApi.bookTickets).mockResolvedValue({
      id: 'bk-99',
      userId: 'u-1',
      eventId: 'evt-up',
      tickets: 2,
      totalPrice: 240,
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      event: { ...upcomingEvent, seatsAvailable: 13 },
    });

    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>,
    );

    await screen.findByText('TypeScript Conf');
    await user.click(screen.getByRole('button', { name: /^book$/i }));

    const qtyInput = await screen.findByLabelText(/tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/13 seats left/i)).toBeInTheDocument();
  });

  it('reads category query param on mount and calls searchEvents with that category', async () => {
    vi.mocked(eventsApi.searchEvents).mockResolvedValue([soldOutEvent]);

    render(
      <MemoryRouter initialEntries={['/events?category=concert']}>
        <EventsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(eventsApi.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'concert' }),
      );
    });
    expect(eventsApi.getUpcomingEvents).not.toHaveBeenCalled();
    expect(await screen.findByText('Sold Out Show')).toBeInTheDocument();
  });
});
