import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as bookingsApi from '../api/bookings';
import type { EventItem } from '../api/types';
import { BookingModal } from './BookingModal';

vi.mock('../api/bookings');

const sampleEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CON-101',
  name: 'Synthwave Live',
  venue: 'Neon Arena',
  category: 'concert',
  eventDate: new Date(Date.now() + 86_400_000).toISOString(),
  ticketPrice: 45.5,
  seatsAvailable: 5,
};

describe('BookingModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays live total price as ticket quantity changes', async () => {
    const user = userEvent.setup();
    render(
      <BookingModal
        event={sampleEvent}
        onClose={vi.fn()}
        onBooked={vi.fn()}
      />,
    );

    const qtyInput = screen.getByLabelText(/tickets/i);
    expect(qtyInput).toHaveValue(1);
    expect(screen.getByTestId('booking-total-price')).toHaveTextContent(
      '$45.50',
    );

    await user.clear(qtyInput);
    await user.type(qtyInput, '3');

    expect(screen.getByTestId('booking-total-price')).toHaveTextContent(
      '$136.50',
    );
  });

  it('validates whole-number ticket count between 1 and seatsAvailable before calling API', async () => {
    const user = userEvent.setup();
    render(
      <BookingModal
        event={sampleEvent}
        onClose={vi.fn()}
        onBooked={vi.fn()}
      />,
    );

    const qtyInput = screen.getByLabelText(/tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '6');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(
      await screen.findByText(/cannot exceed 5 available seats/i),
    ).toBeInTheDocument();
    expect(bookingsApi.bookTickets).not.toHaveBeenCalled();
  });

  it('submits booking and invokes onBooked with remaining seats on success', async () => {
    const user = userEvent.setup();
    const onBooked = vi.fn();
    vi.mocked(bookingsApi.bookTickets).mockResolvedValue({
      id: 'bk-1',
      userId: 'u-1',
      eventId: 'evt-1',
      tickets: 2,
      totalPrice: 91,
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      event: { ...sampleEvent, seatsAvailable: 3 },
    });

    render(
      <BookingModal
        event={sampleEvent}
        onClose={vi.fn()}
        onBooked={onBooked}
      />,
    );

    const qtyInput = screen.getByLabelText(/tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingsApi.bookTickets).toHaveBeenCalledWith('evt-1', 2);
      expect(onBooked).toHaveBeenCalledWith(3);
    });
  });

  it('shows API error message when booking fails', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.bookTickets).mockRejectedValue({
      isAxiosError: true,
      response: { data: { message: 'Not enough seats available' } },
    });

    render(
      <BookingModal
        event={sampleEvent}
        onClose={vi.fn()}
        onBooked={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(
      await screen.findByText('Not enough seats available'),
    ).toBeInTheDocument();
  });
});
