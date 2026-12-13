import { useState, type SubmitEvent } from 'react';
import { bookTickets } from '../api/bookings';
import { extractErrorMessage } from '../api/client';
import type { EventItem } from '../api/types';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (updatedSeats: number) => void;
}

/**
 * Modal dialog allowing users to select ticket quantity, preview
 * the live total price, validate availability, and confirm booking.
 */
export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const [ticketInput, setTicketInput] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const parsedTickets = Number(ticketInput);
  const previewQty =
    Number.isFinite(parsedTickets) && parsedTickets > 0 ? parsedTickets : 0;
  const liveTotal = (event.ticketPrice * previewQty).toFixed(2);

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(parsedTickets) || parsedTickets < 1) {
      setError('Tickets must be a whole number of at least 1.');
      return;
    }

    if (parsedTickets > event.seatsAvailable) {
      setError(`Cannot exceed ${event.seatsAvailable} available seats.`);
      return;
    }

    setSubmitting(true);
    try {
      const booking = await bookTickets(event.id, parsedTickets);
      onBooked(booking.event.seatsAvailable);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Reserve seats for ${event.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#262626]/35 px-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md rounded-[16px] border border-[#e5e7eb] bg-[#ffffff] p-6 shadow-[var(--shadow-xl)] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow-label flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#ff4d00]"
              />
              Reservation Summary
            </p>
            <h2
              id="booking-modal-title"
              className="font-display mt-1.5 text-[24px] leading-[1.2] text-[#262626]"
            >
              Book Tickets
            </h2>
            <p className="mt-1 text-[14px] text-[#727272]">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#f9f9f9] text-[13px] text-[#262626] transition-colors hover:bg-[#ffffff]"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 rounded-[8px] border border-[#e5e7eb] bg-[#f9f9f9] p-4 text-[14px] text-[#616161]">
          <div className="flex justify-between">
            <span>Price per ticket</span>
            <span className="font-mono font-medium text-[#262626]">
              ${event.ticketPrice.toFixed(2)}
            </span>
          </div>
          <div className="mt-2 flex justify-between">
            <span>Available seats</span>
            <span className="font-mono font-medium text-[#262626]">
              {event.seatsAvailable}
            </span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-[8px] border border-[#ff4d00]/35 bg-[#fcddcc]/35 px-4 py-2.5 text-[14px] text-[#262626]"
          >
            {error}
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="booking-tickets"
              className="block font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]"
            >
              Number of Tickets
            </label>
            <input
              id="booking-tickets"
              type="number"
              min={1}
              step={1}
              value={ticketInput}
              onChange={(e) => setTicketInput(e.target.value)}
              className="mt-1.5 w-full rounded-[8px] border border-[#e5e7eb] bg-[#ffffff] px-3.5 py-2.5 font-mono text-[14px] text-[#262626] focus:border-[#ff4d00] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between border-t border-[#e5e7eb] pt-4 text-[14px]">
            <span className="text-[#616161]">Total Price</span>
            <span
              data-testid="booking-total-price"
              className="font-mono text-[24px] font-medium text-[#262626]"
            >
              ${liveTotal}
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#e5e7eb] bg-[#f9f9f9] px-4 py-2.5 text-[14px] font-medium text-[#262626] transition-colors hover:bg-[#ffffff]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#ff4d00] px-[18px] py-2.5 text-[14px] font-medium tracking-[0.01em] text-[#ffffff] shadow-[var(--shadow-ember)] transition-colors hover:bg-[#e64500] disabled:opacity-50"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
