import { apiClient } from './client';
import type { EventItem } from './types';

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

/**
 * Fetches all upcoming events sorted chronologically via GET /api/events.
 */
export async function getUpcomingEvents(): Promise<EventItem[]> {
  const { data } = await apiClient.get<EventItem[]>('/events');
  return data;
}

/**
 * Searches events using non-empty filter parameters via GET /api/events/search.
 */
export async function searchEvents(
  params: EventSearchParams,
): Promise<EventItem[]> {
  const query: Record<string, string> = {};

  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string' && value.trim() !== '') {
      query[key] = value.trim();
    }
  }

  const { data } = await apiClient.get<EventItem[]>('/events/search', {
    params: query,
  });
  return data;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDate: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export async function createEvent(
  _payload: CreateEventPayload,
): Promise<EventItem> {
  throw new Error('Not implemented');
}

export async function updateEvent(
  _eventId: string,
  _payload: UpdateEventPayload,
): Promise<EventItem> {
  throw new Error('Not implemented');
}

export async function deleteEvent(_eventId: string): Promise<void> {
  throw new Error('Not implemented');
}

export async function addEventSeats(
  _eventId: string,
  _seats: number,
): Promise<EventItem> {
  throw new Error('Not implemented');
}
