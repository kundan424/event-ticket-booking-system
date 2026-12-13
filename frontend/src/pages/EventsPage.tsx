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
 * Upcoming events catalog dashboard with multi-criteria search filters
 * and a modal ticket reservation flow.
 */
export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') ?? '';
  const initialName = searchParams.get('name') ?? '';

  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<Required<EventSearchParams>>(() => ({
    ...emptyFilters,
    category: initialCategory,
    name: initialName,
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
    const categoryFromUrl = (searchParams.get('category') ?? '').trim();
    const nameFromUrl = (searchParams.get('name') ?? '').trim();
    const fetchInitial =
      categoryFromUrl || nameFromUrl
        ? searchEvents({
            ...(categoryFromUrl ? { category: categoryFromUrl } : {}),
            ...(nameFromUrl ? { name: nameFromUrl } : {}),
          })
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="blueprint-dots rounded-[16px] border border-[#e5e7eb] p-6 sm:p-8 lg:col-span-8">
          <div className="rounded-[16px] border border-[#e5e7eb] bg-[#ffffff] p-6 sm:p-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#e5e7eb] bg-[#f9f9f9] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#ff4d00]"
              />
              Upcoming Schedule
            </span>
            <h1 className="font-display mt-4 text-[36px] leading-[1.1] tracking-[-0.005em] text-[#262626] sm:text-[48px]">
              Upcoming <span className="text-[#ff4d00]">Events</span>
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-[1.5] text-[#727272]">
              Filter upcoming gatherings by venue, category, date, or price and
              reserve seats at the locked ticket rate.
            </p>
          </div>
        </div>

        <aside className="flex flex-col justify-between rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] p-6 lg:col-span-4">
          <div className="rounded-[16px] border border-[#e5e7eb] bg-[#ffffff] p-6">
            <p className="eyebrow-label">Live Availability</p>
            <p className="mt-2 font-mono text-[40px] font-medium leading-none text-[#262626]">
              {events.length}
            </p>
            <p className="mt-2 font-mono text-[12px] text-[#727272]">
              {events.length === 1
                ? 'event matching view'
                : 'events matching view'}
            </p>
          </div>

          <Link
            to="/my-bookings"
            className="mt-4 inline-flex items-center justify-between rounded-full bg-[#262626] px-5 py-3 text-[14px] font-medium text-[#ffffff] transition-colors hover:bg-[#ff4d00]"
          >
            <span>View My Reservations</span>
            <span aria-hidden="true" className="font-mono">
              →
            </span>
          </Link>
        </aside>
      </div>

      <form
        onSubmit={handleSearch}
        className="grid grid-cols-1 gap-4 rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] p-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label
            htmlFor="filter-name"
            className="block font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]"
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
            className="mt-1.5 w-full rounded-[8px] border border-[#e5e7eb] bg-[#ffffff] px-3.5 py-2 text-[14px] text-[#262626] placeholder:text-[#c7c7c7] focus:border-[#ff4d00] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="filter-venue"
            className="block font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]"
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
            className="mt-1.5 w-full rounded-[8px] border border-[#e5e7eb] bg-[#ffffff] px-3.5 py-2 text-[14px] text-[#262626] placeholder:text-[#c7c7c7] focus:border-[#ff4d00] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="filter-category"
            className="block font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]"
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
            className="mt-1.5 w-full rounded-[8px] border border-[#e5e7eb] bg-[#ffffff] px-3.5 py-2 text-[14px] text-[#262626] placeholder:text-[#c7c7c7] focus:border-[#ff4d00] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="filter-min-price"
              className="block font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]"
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
              className="mt-1.5 w-full rounded-[8px] border border-[#e5e7eb] bg-[#ffffff] px-3 py-2 font-mono text-[13px] text-[#262626] focus:border-[#ff4d00] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="block font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]"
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
              className="mt-1.5 w-full rounded-[8px] border border-[#e5e7eb] bg-[#ffffff] px-3 py-2 font-mono text-[13px] text-[#262626] focus:border-[#ff4d00] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-start-date"
            className="block font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]"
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
            className="mt-1.5 w-full rounded-[8px] border border-[#e5e7eb] bg-[#ffffff] px-3.5 py-2 font-mono text-[13px] text-[#262626] focus:border-[#ff4d00] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="filter-end-date"
            className="block font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]"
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
            className="mt-1.5 w-full rounded-[8px] border border-[#e5e7eb] bg-[#ffffff] px-3.5 py-2 font-mono text-[13px] text-[#262626] focus:border-[#ff4d00] focus:outline-none"
          />
        </div>

        <div className="flex items-end gap-3 sm:col-span-2">
          <button
            type="submit"
            className="rounded-full bg-[#ff4d00] px-[18px] py-2.5 text-[14px] font-medium tracking-[0.01em] text-[#ffffff] shadow-[var(--shadow-ember)] transition-colors hover:bg-[#e64500]"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-full border border-[#e5e7eb] bg-[#ffffff] px-[18px] py-2.5 text-[14px] font-medium text-[#262626] transition-colors hover:bg-[#f9f9f9]"
          >
            Reset
          </button>
        </div>
      </form>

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
          Loading events...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] p-10 text-center text-[14px] text-[#727272]">
          No matching events found. Try adjusting your search filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const isPast = new Date(event.eventDate).getTime() <= nowMs;
            const isSoldOut = event.seatsAvailable === 0;
            const disabled = isPast || isSoldOut;

            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] p-6 transition-colors hover:border-[#262626]/20 hover:bg-[#ffffff]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] text-[#727272]">
                      {event.eventCode}
                    </span>
                    <span className="rounded-full border border-[#e5e7eb] bg-[#ffffff] px-3 py-0.5 font-mono text-[12px] capitalize text-[#262626]">
                      {event.category}
                    </span>
                  </div>

                  <h2 className="text-[20px] font-medium leading-[1.3] text-[#262626]">
                    {event.name}
                  </h2>

                  <p className="text-[14px] text-[#616161]">{event.venue}</p>
                  <p className="font-mono text-[12px] text-[#727272]">
                    {new Date(event.eventDate).toLocaleString()}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#e5e7eb] pt-4">
                  <div>
                    <p className="font-mono text-[16px] font-medium text-[#262626]">
                      ${event.ticketPrice.toFixed(2)}
                    </p>
                    <p className="font-mono text-[12px] text-[#727272]">
                      {event.seatsAvailable} seats left
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedEvent(event)}
                    className="rounded-full bg-[#ff4d00] px-[18px] py-2 text-[14px] font-medium tracking-[0.01em] text-[#ffffff] shadow-[var(--shadow-ember)] transition-colors hover:bg-[#e64500] disabled:cursor-not-allowed disabled:border disabled:border-[#e5e7eb] disabled:bg-[#ffffff] disabled:text-[#949494] disabled:shadow-none"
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
