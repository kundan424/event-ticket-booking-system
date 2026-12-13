import { useCallback, useEffect, useState, type SubmitEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
 * Botanical-styled upcoming events landing dashboard with multi-criteria search
 * and a modal ticket reservation flow.
 */
export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') ?? '';

  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<Required<EventSearchParams>>(() => ({
    ...emptyFilters,
    category: initialCategory,
  }));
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
    const categoryFromUrl = searchParams.get('category') ?? '';
    const fetchInitial = categoryFromUrl.trim()
      ? searchEvents({ category: categoryFromUrl.trim() })
      : getUpcomingEvents();

    void fetchInitial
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
  }, [searchParams]);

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
    if (searchParams.toString() !== '') {
      setSearchParams({});
      return;
    }
    void loadUpcoming();
  };

  const handleBooked = (eventId: string, updatedSeats: number) => {
    setEvents((prev) =>
      prev.map((item) =>
        item.id === eventId ? { ...item, seatsAvailable: updatedSeats } : item,
      ),
    );
    setSelectedEvent(null);
    setNotice('Tickets confirmed. View or manage your reservation in My Bookings.');
  };

  return (
    <section className="space-y-10">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-[14px] bg-[#e1f4df] p-7 sm:p-[42px] lg:col-span-8">
          <span className="eyebrow-label inline-block rounded-full bg-[#fffefc] px-3.5 py-1.5">
            Upcoming Schedule
          </span>
          <h1 className="font-display mt-4 text-[40px] leading-[1.15] tracking-[-0.02em] text-[#0f3e17] sm:text-[56px] sm:tracking-[-0.03em]">
            Upcoming Events
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#222222]">
            Filter upcoming gatherings by venue, category, date, or price and
            reserve seats at the locked ticket rate.
          </p>
        </div>

        <aside className="flex flex-col justify-between rounded-[14px] bg-[#b6ced5] p-7 lg:col-span-4">
          <div className="rounded-[14px] bg-[#fffefc] p-6">
            <p className="eyebrow-label">Live Availability</p>
            <p className="font-display mt-2 text-[40px] leading-none text-[#0f3e17]">
              {events.length}
            </p>
            <p className="mt-1 text-xs text-[#222222]/80">
              {events.length === 1 ? 'event matching view' : 'events matching view'}
            </p>
          </div>

          <Link
            to="/my-bookings"
            className="mt-4 inline-flex items-center justify-between rounded-[14px] bg-[#0f3e17] px-5 py-3 text-sm font-normal text-[#fffefc] transition-colors hover:bg-[#0c2f10]"
          >
            <span>View My Reservations</span>
            <span aria-hidden="true">→</span>
          </Link>
        </aside>
      </div>

      <form
        onSubmit={handleSearch}
        className="grid grid-cols-1 gap-4 rounded-[14px] bg-[#cfe7d3] p-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label
            htmlFor="filter-name"
            className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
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
            className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-3.5 py-2 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="filter-venue"
            className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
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
            className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-3.5 py-2 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="filter-category"
            className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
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
            className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-3.5 py-2 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="filter-min-price"
              className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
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
              className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-3 py-2 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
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
              className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-3 py-2 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-start-date"
            className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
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
            className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-3.5 py-2 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="filter-end-date"
            className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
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
            className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-3.5 py-2 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
          />
        </div>

        <div className="flex items-end gap-2.5 sm:col-span-2">
          <button
            type="submit"
            className="rounded-[14px] bg-[#0f3e17] px-5 py-2.5 text-sm font-normal text-[#fffefc] transition-colors hover:bg-[#0c2f10]"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-[14px] bg-[#fffefc] px-5 py-2.5 text-sm text-[#0f3e17] transition-colors hover:bg-[#e1f4df]"
          >
            Reset
          </button>
        </div>
      </form>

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
          Loading events...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-[14px] bg-[#e1f4df] p-10 text-center text-sm text-[#0f3e17]">
          No matching events found. Try adjusting your search filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const isPast = new Date(event.eventDate).getTime() <= nowMs;
            const isSoldOut = event.seatsAvailable === 0;
            const disabled = isPast || isSoldOut;

            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-[14px] bg-[#e1f4df] p-7"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#222222]/80">
                      {event.eventCode}
                    </span>
                    <span className="rounded-full bg-[#fffefc] px-3 py-1 text-xs capitalize text-[#0f3e17]">
                      {event.category}
                    </span>
                  </div>

                  <h2 className="font-display text-[26px] leading-[1.2] text-[#0f3e17]">
                    {event.name}
                  </h2>

                  <p className="text-sm text-[#222222]">{event.venue}</p>
                  <p className="text-xs text-[#222222]/75">
                    {new Date(event.eventDate).toLocaleString()}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#cfe7d3] pt-4">
                  <div>
                    <p className="text-lg font-normal text-[#0f3e17]">
                      ${event.ticketPrice.toFixed(2)}
                    </p>
                    <p className="text-xs text-[#222222]/80">
                      {event.seatsAvailable} seats left
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedEvent(event)}
                    className="rounded-[14px] bg-[#0f3e17] px-5 py-2.5 text-sm font-normal text-[#fffefc] transition-colors hover:bg-[#0c2f10] disabled:cursor-not-allowed disabled:bg-[#fffefc] disabled:text-[#222222]/50"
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
