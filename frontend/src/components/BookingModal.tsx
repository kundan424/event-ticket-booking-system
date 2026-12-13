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
 * Botanical modal dialog allowing users to select ticket quantity, preview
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c2f10]/45 px-4"
    >
      <div className="w-full max-w-md rounded-[14px] bg-[#b6ced5] p-5 sm:p-6">
        <div className="rounded-[14px] bg-[#fffefc] p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow-label">Reservation Summary</p>
              <h2
                id="booking-modal-title"
                className="font-display mt-1 text-[28px] leading-[1.2] text-[#0f3e17]"
              >
                Book Tickets
              </h2>
              <p className="mt-1 text-sm text-[#222222]/80">{event.name}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking modal"
              className="rounded-[7px] px-2.5 py-1 text-sm text-[#222222] transition-colors hover:bg-[#e1f4df]"
            >
              ✕
            </button>
          </div>

          <div className="mt-5 rounded-[14px] bg-[#e1f4df] p-4 text-sm text-[#222222]">
            <div className="flex justify-between">
              <span>Price per ticket</span>
              <span className="font-medium text-[#0f3e17]">
                ${event.ticketPrice.toFixed(2)}
              </span>
            </div>
            <div className="mt-1.5 flex justify-between">
              <span>Available seats</span>
              <span className="font-medium text-[#0f3e17]">
                {event.seatsAvailable}
              </span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-[14px] bg-[#e1f4df] px-4 py-2.5 text-sm text-[#0f3e17]"
            >
              {error}
            </div>
          )}

          <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="booking-tickets"
                className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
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
                className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-4 py-2.5 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between border-t border-[#efeeeb] pt-4 text-sm">
              <span className="text-[#222222]">Total Price</span>
              <span
                data-testid="booking-total-price"
                className="font-display text-[26px] text-[#0f3e17]"
              >
                ${liveTotal}
              </span>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[14px] bg-[#e1f4df] px-4 py-2.5 text-sm text-[#0f3e17] transition-colors hover:bg-[#cfe7d3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-[14px] bg-[#0f3e17] px-5 py-2.5 text-sm font-normal text-[#fffefc] transition-colors hover:bg-[#0c2f10] disabled:opacity-50"
              >
                {submitting ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
