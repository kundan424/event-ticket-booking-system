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

export async function getUpcomingEvents(): Promise<EventItem[]> {
  throw new Error('Not implemented');
}

export async function searchEvents(
  _params: EventSearchParams,
): Promise<EventItem[]> {
  throw new Error('Not implemented');
}
