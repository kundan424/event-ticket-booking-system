import { useEffect, useState } from 'react';
import { cancelBooking, getMyBookings } from '../api/bookings';
import { extractErrorMessage } from '../api/client';
import type { BookingItem } from '../api/types';

/**
 * Botanical-styled bookings history page showing status, locked totals,
 * and pre-event cancellation for upcoming CONFIRMED reservations.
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
    <section className="space-y-8">
      <div className="rounded-[14px] bg-[#e1f4df] p-7 sm:p-[42px]">
        <span className="eyebrow-label inline-block rounded-full bg-[#fffefc] px-3.5 py-1.5">
          Reservations
        </span>
        <h1 className="font-display mt-4 text-[40px] leading-[1.15] tracking-[-0.02em] text-[#0f3e17] sm:text-[52px]">
          My Bookings
        </h1>
        <p className="mt-2 max-w-xl text-sm text-[#222222]">
          Review your ticket reservations, locked totals, and cancel upcoming
          confirmed bookings before the event starts.
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-[14px] bg-[#b1dbb8] px-5 py-3.5 text-sm text-[#0f3e17]"
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[14px] bg-[#e1f4df] px-5 py-3.5 text-sm text-[#0f3e17]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-[14px] bg-[#e1f4df] p-8 text-sm text-[#0f3e17]">
          Loading your bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-[14px] bg-[#e1f4df] p-10 text-center text-sm text-[#0f3e17]">
          You have not booked any tickets yet.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isUpcoming =
              new Date(booking.event.eventDate).getTime() > nowMs;
            const canCancel = booking.status === 'CONFIRMED' && isUpcoming;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-[14px] bg-[#cfe7d3] p-6 sm:flex-row sm:items-center sm:p-7"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs text-[#222222]/80">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`rounded-full px-3.5 py-1 text-xs font-medium ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-[#fffefc] text-[#0f3e17]'
                          : 'bg-[#b6ced5] text-[#222222]'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h2 className="font-display text-[26px] leading-[1.2] text-[#0f3e17]">
                    {booking.event.name}
                  </h2>

                  <p className="text-sm text-[#222222]">
                    {booking.event.venue} ·{' '}
                    {new Date(booking.event.eventDate).toLocaleString()}
                  </p>

                  <p className="text-xs text-[#222222]/80">
                    {booking.tickets}{' '}
                    {booking.tickets === 1 ? 'ticket' : 'tickets'} · Total{' '}
                    <span className="font-medium text-[#0f3e17]">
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
                    className="self-start rounded-[14px] bg-[#fffefc] px-4 py-2.5 text-sm font-normal text-[#0f3e17] transition-colors hover:bg-[#0f3e17] hover:text-[#fffefc] disabled:opacity-50 sm:self-center"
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
