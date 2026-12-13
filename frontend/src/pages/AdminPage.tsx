import { useEffect, useState, type SubmitEvent } from 'react';
import { extractErrorMessage } from '../api/client';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  searchEvents,
  updateEvent,
} from '../api/events';
import type { EventItem } from '../api/types';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDate: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const emptyForm: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: '',
  eventDate: '',
  ticketPrice: '0',
  seatsAvailable: '0',
};

/**
 * Formats an ISO timestamp into a local "YYYY-MM-DDTHH:mm" string for datetime-local inputs.
 */
function toDatetimeLocalValue(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Formats a datetime-local value with the browser's local timezone offset so
 * the backend receives a valid ISO-8601 string without shifting wall-clock time.
 */
function toIsoWithLocalOffset(localValue: string): string {
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(localValue)) {
    const parsed = new Date(localValue);
    const offsetMinutes = -parsed.getTimezoneOffset();
    const sign = offsetMinutes >= 0 ? '+' : '-';
    const abs = Math.abs(offsetMinutes);
    const hh = String(Math.floor(abs / 60)).padStart(2, '0');
    const mm = String(abs % 60).padStart(2, '0');
    return `${localValue}:00${sign}${hh}:${mm}`;
  }
  return new Date(localValue).toISOString();
}

/**
 * Admin console to create, edit, delete, and add seats to events.
 */
export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<EventFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seatAdditions, setSeatAdditions] = useState<Record<string, string>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void searchEvents({})
      .then((data) => {
        if (active) {
          setEvents(data);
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

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const ticketPrice = Number(form.ticketPrice);
    const seatsAvailable = Number(form.seatsAvailable);
    if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
      setError('Ticket price must be a non-negative number.');
      return;
    }
    if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
      setError('Seats available must be a non-negative whole number.');
      return;
    }

    const payload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      eventDate: toIsoWithLocalOffset(form.eventDate),
      ticketPrice,
      seatsAvailable,
    };

    setSubmitting(true);
    try {
      if (editingId) {
        const updated = await updateEvent(editingId, payload);
        setEvents((prev) =>
          prev.map((item) => (item.id === editingId ? updated : item)),
        );
        setNotice(`Updated event "${updated.name}".`);
      } else {
        const created = await createEvent(payload);
        setEvents((prev) => [...prev, created]);
        setNotice(`Created event "${created.name}".`);
      }
      resetForm();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (event: EventItem) => {
    setError(null);
    setNotice(null);
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      eventDate: toDatetimeLocalValue(event.eventDate),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  };

  const handleDelete = async (eventId: string) => {
    setError(null);
    setNotice(null);
    try {
      await deleteEvent(eventId);
      setEvents((prev) => prev.filter((item) => item.id !== eventId));
      if (editingId === eventId) {
        resetForm();
      }
      setNotice('Event deleted.');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleAddSeats = async (eventId: string) => {
    setError(null);
    setNotice(null);
    const seats = Number(seatAdditions[eventId] ?? '0');

    if (!Number.isInteger(seats) || seats < 1) {
      setError('Additional seats must be a whole number of at least 1.');
      return;
    }

    try {
      const updated = await addEventSeats(eventId, seats);
      setEvents((prev) =>
        prev.map((item) => (item.id === eventId ? updated : item)),
      );
      setSeatAdditions((prev) => ({ ...prev, [eventId]: '' }));
      setNotice(`Added ${seats} seats to "${updated.name}".`);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Admin Event Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create new events, update details, add seats, or remove events.
        </p>
      </div>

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

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label
            htmlFor="admin-event-code"
            className="block text-xs font-medium text-slate-700"
          >
            Event Code
          </label>
          <input
            id="admin-event-code"
            type="text"
            required
            value={form.eventCode}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, eventCode: e.target.value }))
            }
            placeholder="EVT-101"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="admin-event-name"
            className="block text-xs font-medium text-slate-700"
          >
            Event Name
          </label>
          <input
            id="admin-event-name"
            type="text"
            required
            value={form.name}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, name: e.target.value }))
            }
            placeholder="Summer Jazz Gala"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="admin-event-venue"
            className="block text-xs font-medium text-slate-700"
          >
            Venue
          </label>
          <input
            id="admin-event-venue"
            type="text"
            required
            value={form.venue}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, venue: e.target.value }))
            }
            placeholder="Grand Arena"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="admin-event-category"
            className="block text-xs font-medium text-slate-700"
          >
            Category
          </label>
          <input
            id="admin-event-category"
            type="text"
            required
            value={form.category}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, category: e.target.value }))
            }
            placeholder="concert"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="admin-event-date"
            className="block text-xs font-medium text-slate-700"
          >
            Date &amp; Time
          </label>
          <input
            id="admin-event-date"
            type="datetime-local"
            required
            value={form.eventDate}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, eventDate: e.target.value }))
            }
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="admin-event-price"
            className="block text-xs font-medium text-slate-700"
          >
            Ticket Price
          </label>
          <input
            id="admin-event-price"
            type="number"
            min={0}
            step="0.01"
            required
            value={form.ticketPrice}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, ticketPrice: e.target.value }))
            }
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="admin-event-seats"
            className="block text-xs font-medium text-slate-700"
          >
            Seats Available
          </label>
          <input
            id="admin-event-seats"
            type="number"
            min={0}
            step={1}
            required
            value={form.seatsAvailable}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, seatsAvailable: e.target.value }))
            }
            className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {editingId ? 'Save Changes' : 'Create Event'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <p className="text-sm text-slate-600">Loading events...</p>
      ) : events.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
          No events created yet.
        </p>
      ) : (
        <div className="space-y-3">
          {events.map((event) => (
            <article
              key={event.id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono">{event.eventCode}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 capitalize text-slate-700">
                    {event.category}
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {event.name}
                </h2>
                <p className="text-sm text-slate-600">
                  {event.venue} · {new Date(event.eventDate).toLocaleString()} ·{' '}
                  <span className="font-medium text-slate-900">
                    ${event.ticketPrice.toFixed(2)}
                  </span>{' '}
                  · {event.seatsAvailable} seats
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={1}
                  step={1}
                  aria-label={`Add seats for ${event.eventCode}`}
                  placeholder="Seats"
                  value={seatAdditions[event.id] ?? ''}
                  onChange={(e) =>
                    setSeatAdditions((prev) => ({
                      ...prev,
                      [event.id]: e.target.value,
                    }))
                  }
                  className="w-24 rounded border border-slate-300 px-2 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => void handleAddSeats(event.id)}
                  className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  Add Seats
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(event)}
                  className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(event.id)}
                  className="rounded border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
