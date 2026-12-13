import { useEffect, useState } from 'react';
import { cancelBooking, getMyBookings } from '../api/bookings';
import { extractErrorMessage } from '../api/client';
import type { BookingItem } from '../api/types';

/**
 * Bookings history page showing status, locked totals,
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
      <div className="blueprint-dots rounded-[16px] border border-[#e5e7eb] p-6 sm:p-8">
        <div className="rounded-[16px] border border-[#e5e7eb] bg-[#ffffff] p-6 sm:p-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#e5e7eb] bg-[#f9f9f9] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#ff4d00]"
            />
            Reservations
          </span>
          <h1 className="font-display mt-4 text-[36px] leading-[1.1] tracking-[-0.005em] text-[#262626] sm:text-[48px]">
            My <span className="text-[#ff4d00]">Bookings</span>
          </h1>
          <p className="mt-2 max-w-xl text-[15px] text-[#727272]">
            Review your ticket reservations, locked totals, and cancel upcoming
            confirmed bookings before the event starts.
          </p>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-[8px] border border-[#e5e7eb] bg-[#f9f9f9] px-5 py-3.5 text-[14px] text-[#262626]"
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-[#ff4d00]"
          />
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[8px] border border-[#ff4d00]/35 bg-[#fcddcc]/35 px-5 py-3.5 text-[14px] text-[#262626]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] p-8 font-mono text-[13px] text-[#727272]">
          Loading your bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] p-10 text-center text-[14px] text-[#727272]">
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
                className="flex flex-col justify-between gap-4 rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] p-6 sm:flex-row sm:items-center sm:p-7"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[12px] text-[#727272]">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 font-mono text-[12px] font-medium ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-[#ff4d00] text-[#ffffff]'
                          : 'border border-[#e5e7eb] bg-[#ffffff] text-[#727272]'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h2 className="text-[20px] font-medium leading-[1.3] text-[#262626]">
                    {booking.event.name}
                  </h2>

                  <p className="text-[14px] text-[#616161]">
                    {booking.event.venue} ·{' '}
                    <span className="font-mono text-[12px] text-[#727272]">
                      {new Date(booking.event.eventDate).toLocaleString()}
                    </span>
                  </p>

                  <p className="font-mono text-[12px] text-[#727272]">
                    {booking.tickets}{' '}
                    {booking.tickets === 1 ? 'ticket' : 'tickets'} · Total{' '}
                    <span className="font-medium text-[#262626]">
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
                    className="self-start rounded-full border border-[#e5e7eb] bg-[#ffffff] px-4 py-2 text-[14px] font-medium text-[#262626] transition-colors hover:border-[#ff4d00] hover:text-[#ff4d00] disabled:opacity-50 sm:self-center"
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
