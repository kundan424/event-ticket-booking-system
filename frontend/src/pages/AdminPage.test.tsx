import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as eventsApi from '../api/events';
import type { EventItem } from '../api/types';
import { AdminPage } from './AdminPage';

vi.mock('../api/events');

const existingEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'ADM-101',
  name: 'Admin Managed Conf',
  venue: 'Main Hall',
  category: 'conference',
  eventDate: '2027-06-15T10:00:00.000Z',
  ticketPrice: 90,
  seatsAvailable: 50,
};

describe('AdminPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a new event and displays duplicate eventCode error alerts', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.searchEvents).mockResolvedValue([existingEvent]);
    vi.mocked(eventsApi.createEvent).mockResolvedValue({
      id: 'evt-2',
      eventCode: 'NEW-202',
      name: 'New Jazz Gala',
      venue: 'Blue Hall',
      category: 'concert',
      eventDate: '2027-07-20T19:00:00.000Z',
      ticketPrice: 65,
      seatsAvailable: 100,
    });

    render(
      <MemoryRouter>
        <AdminPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Admin Managed Conf')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/event code/i), 'NEW-202');
    await user.type(screen.getByLabelText(/event name/i), 'New Jazz Gala');
    await user.type(screen.getByLabelText(/venue/i), 'Blue Hall');
    await user.type(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/date & time/i), '2027-07-20T19:00');
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), '65');
    await user.clear(screen.getByLabelText(/seats available/i));
    await user.type(screen.getByLabelText(/seats available/i), '100');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText('New Jazz Gala')).toBeInTheDocument();
    expect(eventsApi.createEvent).toHaveBeenCalledWith({
      eventCode: 'NEW-202',
      name: 'New Jazz Gala',
      venue: 'Blue Hall',
      category: 'concert',
      eventDate: expect.stringContaining('2027-07-20T19:00'),
      ticketPrice: 65,
      seatsAvailable: 100,
    });

    vi.mocked(eventsApi.createEvent).mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        data: { message: 'An event with code "ADM-101" already exists' },
      },
    });
    await user.type(screen.getByLabelText(/event code/i), 'ADM-101');
    await user.type(screen.getByLabelText(/event name/i), 'Duplicate Show');
    await user.type(screen.getByLabelText(/venue/i), 'Blue Hall');
    await user.type(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/date & time/i), '2027-07-20T19:00');
    await user.click(screen.getByRole('button', { name: /create event/i }));
    expect(
      await screen.findByText('An event with code "ADM-101" already exists'),
    ).toBeInTheDocument();
  });

  it('updates an event, adds seats, and deletes an event', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.searchEvents).mockResolvedValue([existingEvent]);
    vi.mocked(eventsApi.addEventSeats).mockResolvedValue({
      ...existingEvent,
      seatsAvailable: 80,
    });
    vi.mocked(eventsApi.updateEvent).mockResolvedValue({
      ...existingEvent,
      name: 'Updated Conf Name',
      seatsAvailable: 80,
    });
    vi.mocked(eventsApi.deleteEvent).mockResolvedValue();

    render(
      <MemoryRouter>
        <AdminPage />
      </MemoryRouter>,
    );

    await screen.findByText('Admin Managed Conf');

    // Add seats
    const addSeatsInput = screen.getByLabelText(/add seats for adm-101/i);
    await user.clear(addSeatsInput);
    await user.type(addSeatsInput, '30');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    await waitFor(() => {
      expect(eventsApi.addEventSeats).toHaveBeenCalledWith('evt-1', 30);
    });
    expect(await screen.findByText(/80 seats/i)).toBeInTheDocument();

    // Edit event
    await user.click(screen.getByRole('button', { name: /^edit$/i }));
    const nameInput = screen.getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Conf Name');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText('Updated Conf Name')).toBeInTheDocument();

    // Delete event
    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(eventsApi.deleteEvent).toHaveBeenCalledWith('evt-1');
    });
    expect(screen.queryByText('Updated Conf Name')).not.toBeInTheDocument();
  });
});
