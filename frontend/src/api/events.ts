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

/**
 * Creates a new event (Admin only) via POST /api/events.
 */
export async function createEvent(
  payload: CreateEventPayload,
): Promise<EventItem> {
  const { data } = await apiClient.post<EventItem>('/events', payload);
  return data;
}

/**
 * Updates an existing event (Admin only) via PUT /api/events/:id.
 */
export async function updateEvent(
  eventId: string,
  payload: UpdateEventPayload,
): Promise<EventItem> {
  const { data } = await apiClient.put<EventItem>(
    `/events/${eventId}`,
    payload,
  );
  return data;
}

/**
 * Deletes an event (Admin only) via DELETE /api/events/:id.
 */
export async function deleteEvent(eventId: string): Promise<void> {
  await apiClient.delete(`/events/${eventId}`);
}

/**
 * Increments available seats on an event (Admin only) via POST /api/events/:id/add-seats.
 */
export async function addEventSeats(
  eventId: string,
  seats: number,
): Promise<EventItem> {
  const { data } = await apiClient.post<EventItem>(
    `/events/${eventId}/add-seats`,
    { seats },
  );
  return data;
}
