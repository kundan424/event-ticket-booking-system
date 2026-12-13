import { useCallback, useEffect, useState, type SubmitEvent } from 'react';
import { extractErrorMessage } from '../api/client';
import {
  getUpcomingEvents,
  searchEvents,
  type EventSearchParams,
} from '../api/events';
import type { EventItem } from '../api/types';
import { BookingModal } from '../components/BookingModal';

const emptyFilters: Required<EventSearchParams> = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

/**
 * Displays upcoming events, multi-criteria search filters, and a booking modal.
 */
export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] =
    useState<Required<EventSearchParams>>(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadUpcoming = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getUpcomingEvents();
      setEvents(data);
      setNowMs(Date.now());
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void getUpcomingEvents()
      .then((data) => {
        if (active) {
          setEvents(data);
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

  const handleSearch = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const data = await searchEvents(filters);
      setEvents(data);
      setNowMs(Date.now());
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFilters(emptyFilters);
    setNotice(null);
    void loadUpcoming();
  };

  const handleBooked = (eventId: string, updatedSeats: number) => {
    setEvents((prev) =>
      prev.map((item) =>
        item.id === eventId ? { ...item, seatsAvailable: updatedSeats } : item,
      ),
    );
    setSelectedEvent(null);
    setNotice('Tickets booked successfully.');
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Upcoming Events
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Browse upcoming events, filter by category or price, and book seats.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label
            htmlFor="filter-name"
            className="block text-xs font-medium text-slate-700"
          >
            Event Name
          </label>
          <input
            id="filter-name"
            type="text"
            value={filters.name}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, name: e.target.value }))
            }
            placeholder="e.g. Jazz"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="filter-venue"
            className="block text-xs font-medium text-slate-700"
          >
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, venue: e.target.value }))
            }
            placeholder="e.g. Metro Hall"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="filter-category"
            className="block text-xs font-medium text-slate-700"
          >
            Category
          </label>
          <input
            id="filter-category"
            type="text"
            value={filters.category}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, category: e.target.value }))
            }
            placeholder="concert, conference..."
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="filter-min-price"
              className="block text-xs font-medium text-slate-700"
            >
              Min Price
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              step="0.01"
              value={filters.minPrice}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, minPrice: e.target.value }))
              }
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="block text-xs font-medium text-slate-700"
            >
              Max Price
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              step="0.01"
              value={filters.maxPrice}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
              }
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-start-date"
            className="block text-xs font-medium text-slate-700"
          >
            Start Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, startDate: e.target.value }))
            }
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="filter-end-date"
            className="block text-xs font-medium text-slate-700"
          >
            End Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, endDate: e.target.value }))
            }
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div className="flex items-end gap-2 sm:col-span-2">
          <button
            type="submit"
            className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
          >
            Reset
          </button>
        </div>
      </form>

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
        <p className="text-sm text-slate-600">Loading events...</p>
      ) : events.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
          No matching events found.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const isPast = new Date(event.eventDate).getTime() <= nowMs;
            const isSoldOut = event.seatsAvailable === 0;
            const disabled = isPast || isSoldOut;

            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono">{event.eventCode}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 capitalize text-slate-700">
                      {event.category}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {event.name}
                  </h2>
                  <p className="text-sm text-slate-600">{event.venue}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(event.eventDate).toLocaleString()}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-base font-semibold text-slate-900">
                      ${event.ticketPrice.toFixed(2)}
                    </p>
                    <p className="text-xs text-slate-600">
                      {event.seatsAvailable} seats left
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedEvent(event)}
                    className="rounded bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                  >
                    {isPast ? 'Started' : isSoldOut ? 'Sold Out' : 'Book'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={(updatedSeats) =>
            handleBooked(selectedEvent.id, updatedSeats)
          }
        />
      )}
    </section>
  );
}
