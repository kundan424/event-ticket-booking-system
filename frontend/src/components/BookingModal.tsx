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
 * Modal dialog allowing users to choose ticket quantity, preview the live
 * total price, validate whole-number availability, and submit a booking.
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
    >
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="booking-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              Book Tickets
            </h2>
            <p className="mt-1 text-sm text-slate-600">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 rounded bg-slate-50 p-3 text-sm text-slate-700">
          <div className="flex justify-between">
            <span>Price per ticket</span>
            <span className="font-medium">${event.ticketPrice.toFixed(2)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span>Available seats</span>
            <span className="font-medium">{event.seatsAvailable}</span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="booking-tickets"
              className="block text-sm font-medium text-slate-700"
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
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-sm">
            <span className="font-medium text-slate-700">Total Price</span>
            <span
              data-testid="booking-total-price"
              className="text-base font-semibold text-slate-900"
            >
              ${liveTotal}
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
