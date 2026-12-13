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
