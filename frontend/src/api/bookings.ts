import { apiClient } from './client';
import type { BookingItem } from './types';

/**
 * Books the requested whole number of tickets for an event via POST /api/events/:id/book.
 */
export async function bookTickets(
  eventId: string,
  tickets: number,
): Promise<BookingItem> {
  const { data } = await apiClient.post<BookingItem>(
    `/events/${eventId}/book`,
    { tickets },
  );
  return data;
}

/**
 * Fetches all bookings belonging to the signed-in user via GET /api/bookings/me.
 */
export async function getMyBookings(): Promise<BookingItem[]> {
  const { data } = await apiClient.get<BookingItem[]>('/bookings/me');
  return data;
}

/**
 * Cancels a CONFIRMED upcoming booking via POST /api/bookings/:id/cancel.
 */
export async function cancelBooking(bookingId: string): Promise<BookingItem> {
  const { data } = await apiClient.post<BookingItem>(
    `/bookings/${bookingId}/cancel`,
  );
  return data;
}
