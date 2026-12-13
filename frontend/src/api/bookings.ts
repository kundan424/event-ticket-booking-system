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

export async function getMyBookings(): Promise<BookingItem[]> {
  throw new Error('Not implemented');
}

export async function cancelBooking(
  _bookingId: string,
): Promise<BookingItem> {
  throw new Error('Not implemented');
}
