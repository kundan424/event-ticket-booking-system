import type { BookingItem } from './types';

export async function bookTickets(
  _eventId: string,
  _tickets: number,
): Promise<BookingItem> {
  throw new Error('Not implemented');
}
