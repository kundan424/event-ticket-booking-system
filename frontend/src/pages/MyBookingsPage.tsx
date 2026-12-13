import { useEffect, useState } from 'react';
import { cancelBooking, getMyBookings } from '../api/bookings';
import { extractErrorMessage } from '../api/client';
import type { BookingItem } from '../api/types';

/**
 * Lists the signed-in user's bookings and lets them cancel upcoming CONFIRMED bookings.
 */
export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    void getMyBookings()
      .then((data) => {
        if (active) {
          setBookings(data);
          setNowMs(Date.now());
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(extractErrorMessage(err));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCancel = async (bookingId: string) => {
    setError(null);
    setNotice(null);
    setCancellingId(bookingId);

    try {
      const updated = await cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? updated : item)),
      );
      setNotice('Booking cancelled and seats restored.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review your ticket reservations and cancel upcoming bookings if needed.
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800"
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-600">Loading your bookings...</p>
      ) : bookings.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
          You have not booked any tickets yet.
        </p>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => {
            const isUpcoming =
              new Date(booking.event.eventDate).getTime() > nowMs;
            const canCancel =
              booking.status === 'CONFIRMED' && isUpcoming;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {booking.event.name}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {booking.event.venue} ·{' '}
                    {new Date(booking.event.eventDate).toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-500">
                    {booking.tickets}{' '}
                    {booking.tickets === 1 ? 'ticket' : 'tickets'} · Total{' '}
                    <span className="font-semibold text-slate-800">
                      ${booking.totalPrice.toFixed(2)}
                    </span>{' '}
                    · Booked {new Date(booking.bookedAt).toLocaleString()}
                  </p>
                </div>

                {canCancel && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => void handleCancel(booking.id)}
                    className="self-start rounded border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 sm:self-center"
                  >
                    {cancellingId === booking.id
                      ? 'Cancelling...'
                      : 'Cancel Booking'}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
