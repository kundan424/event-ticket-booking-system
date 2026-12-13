import { useEffect, useState, type SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getUpcomingEvents } from '../api/events';
import type { EventItem } from '../api/types';
import { useAuth } from '../context/AuthContext';

const HERO_CHIPS = [
  { label: 'Concerts', value: 'concert' },
  { label: 'Conferences', value: 'conference' },
  { label: 'Sports', value: 'sports' },
  { label: 'Theatre', value: 'theatre' },
] as const;

const CATEGORIES = [
  { label: 'Concert', value: 'concert', tag: 'category=concert' },
  { label: 'Conference', value: 'conference', tag: 'category=conference' },
  { label: 'Sports', value: 'sports', tag: 'category=sports' },
  { label: 'Theatre', value: 'theatre', tag: 'category=theatre' },
] as const;

const STEPS = [
  {
    step: '01',
    title: 'Browse & Filter',
    description:
      'Search upcoming events by name, venue, category, date range, or ticket price.',
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    ),
  },
  {
    step: '02',
    title: 'Reserve Instantly',
    description:
      'Lock in your seats in real time with transparent pricing calculated upfront.',
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6"
        aria-hidden="true"
      >
        <path d="M4 9V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a3 3 0 0 0 0 6v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a3 3 0 0 0 0-6Z" />
        <path d="M9 12h6" />
      </svg>
    ),
  },
  {
    step: '03',
    title: 'Manage Anytime',
    description:
      'Review confirmed reservations in My Bookings and cancel before the event starts.',
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6"
        aria-hidden="true"
      >
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </svg>
    ),
  },
] as const;

/**
 * Public landing page at / with a full-bleed technical seating blueprint hero,
 * interactive quick-search pill bar, category links, max-3 preview, and 3-step guide.
 */
export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState('');
  const [previewEvents, setPreviewEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [requiresSignIn, setRequiresSignIn] = useState(false);

  useEffect(() => {
    let active = true;
    void getUpcomingEvents()
      .then((data) => {
        if (!active) {
          return;
        }
        const now = Date.now();
        const upcoming = data
          .filter((event) => new Date(event.eventDate).getTime() > now)
          .slice(0, 3);
        setPreviewEvents(upcoming);
        setRequiresSignIn(false);
      })
      .catch(() => {
        if (active) {
          setPreviewEvents([]);
          setRequiresSignIn(true);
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

  const handleHeroSearch = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = heroQuery.trim();
    navigate(
      trimmed ? `/events?name=${encodeURIComponent(trimmed)}` : '/events',
    );
  };

  return (
    <div>
      <section
        className="relative overflow-hidden border-b border-[#e5e7eb] bg-[#ffffff] bg-cover bg-center"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at center, rgba(255, 255, 255, 0.88) 0%, rgba(255, 255, 255, 0.52) 55%, rgba(255, 255, 255, 0.14) 100%), url('/hero-blueprint-bg.jpg')",
        }}
      >
        <div className="mx-auto max-w-[1200px] px-6 py-16 text-center sm:py-24">
          <div className="mx-auto max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#e5e7eb] bg-[#ffffff]/95 px-4 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.04em] text-[#616161] shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#ff4d00]"
              />
              01 LIVE SEAT INVENTORY
            </span>

            <h1 className="font-display mt-7 text-[44px] leading-[1.06] tracking-[-0.02em] text-[#262626] sm:text-[58px]">
              Live stages,
              <span className="block text-[#ff4d00]">reserved with ease.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-[560px] text-[15px] leading-[1.55] text-[#616161] sm:text-[16px]">
              Discover upcoming concerts, conferences, sports fixtures, and
              theatre evenings with real-time atomic seat availability and
              instant booking control.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mx-auto mt-8 flex w-full max-w-[680px] flex-wrap items-center gap-2 rounded-full border border-[#e5e7eb] bg-[#ffffff] py-2 pl-5 pr-2 shadow-[var(--shadow-subtle),var(--shadow-xl-2)] sm:flex-nowrap"
            >
              <div className="flex min-w-[180px] flex-1 items-center gap-2.5">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4 shrink-0 text-[#949494]"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  aria-label="Search events, venues, or categories"
                  placeholder="Search events, venues, or categories..."
                  className="w-full bg-transparent text-[14px] text-[#262626] placeholder:text-[#949494] focus:outline-none"
                />
              </div>

              <span
                aria-hidden="true"
                className="hidden h-5 w-px bg-[#e5e7eb] sm:block"
              />

              <div className="hidden items-center gap-1.5 sm:flex">
                {HERO_CHIPS.map((chip) => (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => navigate(`/events?category=${chip.value}`)}
                    className="rounded-full border border-[#e5e7eb] bg-[#f9f9f9] px-3 py-1 font-mono text-[12px] font-medium text-[#262626] transition-colors hover:border-[#ff4d00]/40 hover:bg-[#ffffff]"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                aria-label="Search events"
                className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff4d00] text-[#ffffff] transition-colors hover:bg-[#e64500]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </button>
            </form>

            <p className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-[#727272]">
              <span>99.9% atomic locking precision</span>
              <span aria-hidden="true" className="text-[#ff4d00]">
                •
              </span>
              <span>12,480+ live seats tracked</span>
              <span aria-hidden="true" className="text-[#ff4d00]">
                •
              </span>
              <span>Instant confirmation</span>
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/events"
                className="rounded-full bg-[#ff4d00] px-6 py-3 text-[14px] font-medium tracking-[0.01em] text-[#ffffff] shadow-[var(--shadow-ember)] transition-colors hover:bg-[#e64500]"
              >
                Explore All Events
              </Link>
              {isAuthenticated ? (
                <Link
                  to="/my-bookings"
                  className="rounded-full border border-[#e5e7eb] bg-[#ffffff] px-6 py-3 text-[14px] font-medium text-[#262626] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-[#f9f9f9]"
                >
                  My Bookings
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="rounded-full border border-[#e5e7eb] bg-[#ffffff] px-6 py-3 text-[14px] font-medium text-[#262626] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-[#f9f9f9]"
                >
                  Sign Up
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1200px] space-y-20 px-6 py-16">
        <section className="space-y-6">
          <div className="border-l-2 border-[#ff4d00] pl-4">
            <p className="eyebrow-label flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-1 w-1 rounded-full bg-[#ff4d00]"
              />
              01 / Browse by Category
            </p>
            <h2 className="font-display mt-2 text-[28px] leading-[1.15] tracking-[-0.005em] text-[#262626] sm:text-[40px]">
              Find your kind of{' '}
              <span className="text-[#ff4d00]">live event</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((item) => (
              <Link
                key={item.value}
                to={`/events?category=${item.value}`}
                className="group flex items-center justify-between rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] p-6 transition-colors hover:border-[#262626]/25 hover:bg-[#ffffff]"
              >
                <div>
                  <p className="text-[16px] font-medium text-[#262626]">
                    {item.label}
                  </p>
                  <p className="mt-1 font-mono text-[12px] text-[#727272]">
                    /{item.tag}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#ffffff] font-mono text-[13px] text-[#ff4d00] transition-colors group-hover:bg-[#ff4d00] group-hover:text-[#ffffff]"
                >
                  →
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="border-l-2 border-[#ff4d00] pl-4">
              <p className="eyebrow-label flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-1 w-1 rounded-full bg-[#ff4d00]"
                />
                02 / On the Calendar
              </p>
              <h2 className="font-display mt-2 text-[28px] leading-[1.15] tracking-[-0.005em] text-[#262626] sm:text-[40px]">
                Upcoming Events Preview
              </h2>
            </div>

            <Link
              to="/events"
              className="rounded-full bg-[#ff4d00] px-[18px] py-2.5 text-[14px] font-medium tracking-[0.01em] text-[#ffffff] shadow-[var(--shadow-ember)] transition-colors hover:bg-[#e64500]"
            >
              See All Events
            </Link>
          </div>

          {loading ? (
            <div className="rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] p-8 font-mono text-[13px] text-[#727272]">
              Loading upcoming preview...
            </div>
          ) : requiresSignIn ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[#e5e7eb] bg-[#ffffff] p-7 shadow-[var(--shadow-xl-2)]">
              <div>
                <p className="text-[20px] font-medium text-[#262626]">
                  Sign in to browse live upcoming events
                </p>
                <p className="mt-1 text-[14px] text-[#727272]">
                  Log in or use the demo credentials to view real-time seat
                  counts and reserve tickets.
                </p>
              </div>
              <Link
                to="/login"
                className="rounded-full bg-[#ff4d00] px-[18px] py-2.5 text-[14px] font-medium tracking-[0.01em] text-[#ffffff] shadow-[var(--shadow-ember)] transition-colors hover:bg-[#e64500]"
              >
                Sign In
              </Link>
            </div>
          ) : previewEvents.length === 0 ? (
            <div className="rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] p-8 text-[14px] text-[#727272]">
              No upcoming events scheduled right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {previewEvents.map((event) => (
                <article
                  key={event.id}
                  className="flex flex-col justify-between rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] p-6"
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
                    <h3 className="text-[20px] font-medium leading-[1.3] text-[#262626]">
                      {event.name}
                    </h3>
                    <p className="text-[14px] text-[#616161]">{event.venue}</p>
                    <p className="font-mono text-[12px] text-[#727272]">
                      {new Date(event.eventDate).toLocaleString()}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#e5e7eb] pt-4">
                    <span className="font-mono text-[15px] font-medium text-[#262626]">
                      ${event.ticketPrice.toFixed(2)}
                    </span>
                    <span className="font-mono text-[12px] text-[#727272]">
                      {event.seatsAvailable} seats left
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-6">
          <div className="border-l-2 border-[#ff4d00] pl-4">
            <p className="eyebrow-label flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-1 w-1 rounded-full bg-[#ff4d00]"
              />
              03 / How It Works
            </p>
            <h2 className="font-display mt-2 text-[28px] leading-[1.15] tracking-[-0.005em] text-[#262626] sm:text-[40px]">
              Simple from discovery to{' '}
              <span className="text-[#ff4d00]">seat check-in</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col items-center rounded-[16px] border border-[#e5e7eb] bg-[#f9f9f9] px-6 py-8 text-center"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#ffffff] text-[#ff4d00]">
                  {item.icon}
                </div>
                <span className="mt-4 rounded-full border border-[#e5e7eb] bg-[#ffffff] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#727272]">
                  STEP {item.step}
                </span>
                <h3 className="mt-3 text-[16px] font-medium text-[#262626]">
                  {item.title}
                </h3>
                <p className="mt-2 text-[14px] text-[#727272]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
