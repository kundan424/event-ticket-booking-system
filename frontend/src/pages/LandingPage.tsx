import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUpcomingEvents } from '../api/events';
import type { EventItem } from '../api/types';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  { label: 'Concert', value: 'concert', surface: 'bg-[#e1f4df]' },
  { label: 'Conference', value: 'conference', surface: 'bg-[#cfe7d3]' },
  { label: 'Sports', value: 'sports', surface: 'bg-[#b1dbb8]' },
  { label: 'Theatre', value: 'theatre', surface: 'bg-[#b6ced5]' },
] as const;

const STEPS = [
  {
    step: '01',
    title: 'Browse & Filter',
    description:
      'Search upcoming events by name, venue, category, date range, or ticket price.',
    surface: 'bg-[#e1f4df]',
  },
  {
    step: '02',
    title: 'Reserve Instantly',
    description:
      'Lock in your seats in real time with transparent pricing calculated upfront.',
    surface: 'bg-[#cfe7d3]',
  },
  {
    step: '03',
    title: 'Manage Anytime',
    description:
      'Review confirmed reservations in My Bookings and cancel before the event starts.',
    surface: 'bg-[#b6ced5]',
  },
] as const;

/**
 * Public botanical landing page at / featuring a full-width hero banner,
 * category quick links, an upcoming events preview (max 3), and a 3-step guide.
 */
export function LandingPage() {
  const { isAuthenticated } = useAuth();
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

  return (
    <div className="space-y-16">
      <section
        className="overflow-hidden rounded-[14px] bg-[#0c2f10] bg-cover bg-center p-8 text-[#fffefc] sm:p-14"
        style={{
          backgroundImage:
            "linear-gradient(135deg, rgba(12, 47, 16, 0.88) 0%, rgba(15, 62, 23, 0.72) 100%), url('/hero-bg.jpg')",
        }}
      >
        <div className="max-w-2xl space-y-5">
          <span className="inline-block rounded-full bg-[#fffefc] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17]">
            Curated Live Experiences
          </span>
          <h1 className="font-display text-[40px] leading-[1.08] tracking-[-0.02em] text-[#fffefc] sm:text-[56px] sm:tracking-[-0.03em]">
            Gatherings &amp; live stages, reserved with ease.
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#fffefc]/90 sm:text-base">
            Discover upcoming concerts, conferences, sports fixtures, and
            theatre evenings with real-time seat availability and flexible
            booking control.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/events"
              className="rounded-[14px] bg-[#fffefc] px-6 py-3 text-sm font-medium text-[#0f3e17] transition-colors hover:bg-[#e1f4df]"
            >
              Explore All Events
            </Link>
            {isAuthenticated ? (
              <Link
                to="/my-bookings"
                className="rounded-[14px] border border-[#fffefc]/45 px-6 py-3 text-sm text-[#fffefc] transition-colors hover:bg-[#fffefc]/10"
              >
                My Bookings
              </Link>
            ) : (
              <Link
                to="/register"
                className="rounded-[14px] border border-[#fffefc]/45 px-6 py-3 text-sm text-[#fffefc] transition-colors hover:bg-[#fffefc]/10"
              >
                Sign Up
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div>
          <p className="eyebrow-label">Browse by Category</p>
          <h2 className="font-display mt-1 text-[32px] leading-[1.2] text-[#0f3e17] sm:text-[40px]">
            Find your kind of evening
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {CATEGORIES.map((item) => (
            <Link
              key={item.value}
              to={`/events?category=${item.value}`}
              className={`flex items-center justify-between rounded-[14px] ${item.surface} p-6 text-[#0f3e17] transition-opacity hover:opacity-90`}
            >
              <span className="font-display text-[24px] leading-none">
                {item.label}
              </span>
              <span aria-hidden="true" className="text-sm">
                →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow-label">On the Calendar</p>
            <h2 className="font-display mt-1 text-[32px] leading-[1.2] text-[#0f3e17] sm:text-[40px]">
              Upcoming Events Preview
            </h2>
          </div>
          <Link
            to="/events"
            className="rounded-[14px] bg-[#0f3e17] px-5 py-2.5 text-sm text-[#fffefc] transition-colors hover:bg-[#0c2f10]"
          >
            See All Events
          </Link>
        </div>

        {loading ? (
          <div className="rounded-[14px] bg-[#e1f4df] p-8 text-sm text-[#0f3e17]">
            Loading upcoming preview...
          </div>
        ) : requiresSignIn ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] bg-[#e1f4df] p-7">
            <div>
              <p className="font-display text-[24px] text-[#0f3e17]">
                Sign in to browse live upcoming events
              </p>
              <p className="mt-1 text-sm text-[#222222]">
                Log in or use the demo credentials to view real-time seat counts
                and book tickets.
              </p>
            </div>
            <Link
              to="/login"
              className="rounded-[14px] bg-[#0f3e17] px-5 py-2.5 text-sm text-[#fffefc] hover:bg-[#0c2f10]"
            >
              Sign In
            </Link>
          </div>
        ) : previewEvents.length === 0 ? (
          <div className="rounded-[14px] bg-[#e1f4df] p-8 text-sm text-[#0f3e17]">
            No upcoming events scheduled right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {previewEvents.map((event) => (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-[14px] bg-[#e1f4df] p-7"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#222222]/80">
                      {event.eventCode}
                    </span>
                    <span className="rounded-full bg-[#fffefc] px-3 py-1 text-xs capitalize text-[#0f3e17]">
                      {event.category}
                    </span>
                  </div>
                  <h3 className="font-display text-[24px] leading-[1.2] text-[#0f3e17]">
                    {event.name}
                  </h3>
                  <p className="text-sm text-[#222222]">{event.venue}</p>
                  <p className="text-xs text-[#222222]/75">
                    {new Date(event.eventDate).toLocaleString()}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#cfe7d3] pt-4 text-sm">
                  <span className="font-medium text-[#0f3e17]">
                    ${event.ticketPrice.toFixed(2)}
                  </span>
                  <span className="text-xs text-[#222222]/80">
                    {event.seatsAvailable} seats left
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-5">
        <div>
          <p className="eyebrow-label">How It Works</p>
          <h2 className="font-display mt-1 text-[32px] leading-[1.2] text-[#0f3e17] sm:text-[40px]">
            Simple from discovery to seat check-in
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className={`rounded-[14px] ${item.surface} p-7`}
            >
              <span className="eyebrow-label rounded-full bg-[#fffefc] px-3 py-1">
                Step {item.step}
              </span>
              <h3 className="font-display mt-4 text-[24px] text-[#0f3e17]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-[#222222]">{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
