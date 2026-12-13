import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as bookingsApi from '../api/bookings';
import type { BookingItem } from '../api/types';
import { MyBookingsPage } from './MyBookingsPage';

vi.mock('../api/bookings');

const upcomingConfirmed: BookingItem = {
  id: 'bk-1',
  userId: 'u-1',
  eventId: 'evt-1',
  tickets: 2,
  totalPrice: 120,
  status: 'CONFIRMED',
  bookedAt: '2026-12-13T10:00:00.000Z',
  event: {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Future Rock Show',
    venue: 'Arena One',
    category: 'concert',
    eventDate: new Date(Date.now() + 86_400_000).toISOString(),
    ticketPrice: 60,
    seatsAvailable: 40,
  },
};

const alreadyCancelled: BookingItem = {
  id: 'bk-2',
  userId: 'u-1',
  eventId: 'evt-2',
  tickets: 1,
  totalPrice: 45,
  status: 'CANCELLED',
  bookedAt: '2026-12-12T10:00:00.000Z',
  event: {
    id: 'evt-2',
    eventCode: 'THR-202',
    name: 'Cancelled Play',
    venue: 'City Theatre',
    category: 'theatre',
    eventDate: new Date(Date.now() + 172_800_000).toISOString(),
    ticketPrice: 45,
    seatsAvailable: 25,
  },
};

const pastConfirmed: BookingItem = {
  id: 'bk-3',
  userId: 'u-1',
  eventId: 'evt-3',
  tickets: 3,
  totalPrice: 90,
  status: 'CONFIRMED',
  bookedAt: '2026-12-10T10:00:00.000Z',
  event: {
    id: 'evt-3',
    eventCode: 'SPT-303',
    name: 'Past Derby Match',
    venue: 'Old Stadium',
    category: 'sports',
    eventDate: new Date(Date.now() - 60_000).toISOString(),
    ticketPrice: 30,
    seatsAvailable: 10,
  },
};

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays bookings with status, tickets, total price, and shows Cancel only for upcoming CONFIRMED bookings', async () => {
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValue([
      upcomingConfirmed,
      alreadyCancelled,
      pastConfirmed,
    ]);

    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Future Rock Show')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Play')).toBeInTheDocument();
    expect(screen.getByText('Past Derby Match')).toBeInTheDocument();
    expect(screen.getByText(/\$120\.00/)).toBeInTheDocument();
    expect(screen.getByText(/2 tickets/i)).toBeInTheDocument();

    // Only the upcoming CONFIRMED booking may show an active Cancel button
    const cancelButtons = screen.getAllByRole('button', {
      name: /cancel booking/i,
    });
    expect(cancelButtons).toHaveLength(1);
  });

  it('cancels an upcoming confirmed booking and updates its status to CANCELLED', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValue([upcomingConfirmed]);
    vi.mocked(bookingsApi.cancelBooking).mockResolvedValue({
      ...upcomingConfirmed,
      status: 'CANCELLED',
    });

    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>,
    );

    const cancelBtn = await screen.findByRole('button', {
      name: /cancel booking/i,
    });
    await user.click(cancelBtn);

    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith('bk-1');
    });

    expect(await screen.findByText('CANCELLED')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /cancel booking/i }),
    ).not.toBeInTheDocument();
  });

  it('displays API error alert when cancellation fails', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValue([upcomingConfirmed]);
    vi.mocked(bookingsApi.cancelBooking).mockRejectedValue({
      isAxiosError: true,
      response: {
        data: { message: 'Cannot cancel a booking after the event has started' },
      },
    });

    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>,
    );

    await user.click(
      await screen.findByRole('button', { name: /cancel booking/i }),
    );

    expect(
      await screen.findByText(
        'Cannot cancel a booking after the event has started',
      ),
    ).toBeInTheDocument();
  });
});
