import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus } from '../generated/prisma/enums';
import { EventRecord } from '../events/events.repository';
import { BookingRecord, BookingsRepository } from './bookings.repository';
import { BookingsService } from './bookings.service';

/**
 * In-memory fake repository to test BookingsService business rules
 * with atomic seat updates and booking snapshots without a live DB.
 */
class InMemoryBookingsRepository implements Pick<
  BookingsRepository,
  'bookTickets' | 'findByUserId' | 'cancelBooking'
> {
  readonly events = new Map<string, EventRecord>();
  readonly bookings: BookingRecord[] = [];
  private nextBookingId = 1;

  seedEvent(event: EventRecord): void {
    this.events.set(event.id, { ...event });
  }

  async bookTickets(params: {
    userId: string;
    eventId: string;
    tickets: number;
    now: Date;
  }): Promise<BookingRecord> {
    const event = this.events.get(params.eventId);
    if (!event) {
      throw new NotFoundException(`Event with id "${params.eventId}" not found`);
    }
    if (event.eventDate.getTime() <= params.now.getTime()) {
      throw new BadRequestException('Cannot book tickets for a past event');
    }
    if (params.tickets > event.seatsAvailable) {
      throw new BadRequestException('Not enough seats available');
    }

    const updatedEvent: EventRecord = {
      ...event,
      seatsAvailable: event.seatsAvailable - params.tickets,
      updatedAt: params.now,
    };
    this.events.set(event.id, updatedEvent);

    const totalPrice = Number(
      (event.ticketPrice * params.tickets).toFixed(2),
    );

    const booking: BookingRecord = {
      id: `booking-${this.nextBookingId++}`,
      userId: params.userId,
      eventId: params.eventId,
      tickets: params.tickets,
      totalPrice,
      status: BookingStatus.CONFIRMED,
      bookedAt: params.now,
      updatedAt: params.now,
      event: updatedEvent,
    };
    this.bookings.push(booking);
    return booking;
  }

  async findByUserId(userId: string): Promise<BookingRecord[]> {
    return this.bookings
      .filter((booking) => booking.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());
  }

  async cancelBooking(params: {
    bookingId: string;
    userId: string;
    now: Date;
  }): Promise<BookingRecord> {
    const index = this.bookings.findIndex((b) => b.id === params.bookingId);
    if (index === -1) {
      throw new NotFoundException(
        `Booking with id "${params.bookingId}" not found`,
      );
    }

    const booking = this.bookings[index];
    if (booking.userId !== params.userId) {
      throw new ForbiddenException('You can only cancel your own booking');
    }
    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('Booking is already cancelled');
    }

    const event = this.events.get(booking.eventId)!;
    if (event.eventDate.getTime() <= params.now.getTime()) {
      throw new BadRequestException(
        'Cannot cancel a booking after the event has started',
      );
    }

    const updatedEvent: EventRecord = {
      ...event,
      seatsAvailable: event.seatsAvailable + booking.tickets,
      updatedAt: params.now,
    };
    this.events.set(event.id, updatedEvent);

    const updatedBooking: BookingRecord = {
      ...booking,
      status: BookingStatus.CANCELLED,
      updatedAt: params.now,
      event: updatedEvent,
    };
    this.bookings[index] = updatedBooking;
    return updatedBooking;
  }
}

describe('BookingsService - bookTickets', () => {
  let bookingsService: BookingsService;
  let bookingsRepository: InMemoryBookingsRepository;

  beforeEach(() => {
    bookingsRepository = new InMemoryBookingsRepository();
    bookingsService = new BookingsService(
      bookingsRepository as unknown as BookingsRepository,
    );

    bookingsRepository.seedEvent({
      id: 'event-1',
      eventCode: 'CON-100',
      name: 'Live Jazz',
      venue: 'Symphony Hall',
      category: 'concert',
      eventDate: new Date(Date.now() + 86_400_000),
      ticketPrice: 49.99,
      seatsAvailable: 10,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  it('books tickets, calculates totalPrice, stores CONFIRMED status, and reduces seatsAvailable', async () => {
    const booking = await bookingsService.bookTickets('user-1', 'event-1', {
      tickets: 3,
    });

    expect(booking).toMatchObject({
      id: 'booking-1',
      userId: 'user-1',
      eventId: 'event-1',
      tickets: 3,
      totalPrice: 149.97,
      status: BookingStatus.CONFIRMED,
      bookedAt: expect.any(Date),
    });

    expect(bookingsRepository.events.get('event-1')?.seatsAvailable).toBe(7);
  });

  it('rejects 0, negative, and non-integer ticket counts without changing seatsAvailable', async () => {
    for (const invalidTickets of [0, -2, 1.5]) {
      await expect(
        bookingsService.bookTickets('user-1', 'event-1', {
          tickets: invalidTickets,
        }),
      ).rejects.toThrow(BadRequestException);
    }

    expect(bookingsRepository.events.get('event-1')?.seatsAvailable).toBe(10);
  });

  it('rejects booking when requested tickets exceed seatsAvailable', async () => {
    await expect(
      bookingsService.bookTickets('user-1', 'event-1', { tickets: 11 }),
    ).rejects.toThrow(BadRequestException);

    expect(bookingsRepository.events.get('event-1')?.seatsAvailable).toBe(10);
  });

  it('rejects booking an event whose date/time has already passed', async () => {
    bookingsRepository.seedEvent({
      id: 'event-past',
      eventCode: 'PAST-100',
      name: 'Old Show',
      venue: 'Old Hall',
      category: 'theatre',
      eventDate: new Date(Date.now() - 60_000),
      ticketPrice: 30,
      seatsAvailable: 20,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      bookingsService.bookTickets('user-1', 'event-past', { tickets: 2 }),
    ).rejects.toThrow(BadRequestException);

    expect(bookingsRepository.events.get('event-past')?.seatsAvailable).toBe(
      20,
    );
  });

  it('throws NotFoundException when the target event does not exist', async () => {
    await expect(
      bookingsService.bookTickets('user-1', 'missing-event', { tickets: 1 }),
    ).rejects.toThrow(NotFoundException);
  });
});

describe('BookingsService - findMyBookings & cancelBooking', () => {
  let bookingsService: BookingsService;
  let bookingsRepository: InMemoryBookingsRepository;

  beforeEach(() => {
    bookingsRepository = new InMemoryBookingsRepository();
    bookingsService = new BookingsService(
      bookingsRepository as unknown as BookingsRepository,
    );

    bookingsRepository.seedEvent({
      id: 'event-1',
      eventCode: 'CON-200',
      name: 'Acoustic Night',
      venue: 'Music Lounge',
      category: 'concert',
      eventDate: new Date(Date.now() + 86_400_000),
      ticketPrice: 40,
      seatsAvailable: 10,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  it('returns only the logged-in user bookings', async () => {
    await bookingsService.bookTickets('user-1', 'event-1', { tickets: 2 });
    await bookingsService.bookTickets('user-2', 'event-1', { tickets: 3 });

    const userOneBookings = await bookingsService.findMyBookings('user-1');

    expect(userOneBookings).toHaveLength(1);
    expect(userOneBookings[0].userId).toBe('user-1');
    expect(userOneBookings[0].tickets).toBe(2);
  });

  it('cancels an own CONFIRMED booking before event start and restores seats', async () => {
    const booking = await bookingsService.bookTickets('user-1', 'event-1', {
      tickets: 4,
    });
    expect(bookingsRepository.events.get('event-1')?.seatsAvailable).toBe(6);

    const cancelled = await bookingsService.cancelBooking(
      booking.id,
      'user-1',
    );

    expect(cancelled.status).toBe(BookingStatus.CANCELLED);
    expect(bookingsRepository.events.get('event-1')?.seatsAvailable).toBe(10);
  });

  it('throws ForbiddenException when another user tries to cancel a booking', async () => {
    const booking = await bookingsService.bookTickets('user-1', 'event-1', {
      tickets: 2,
    });

    await expect(
      bookingsService.cancelBooking(booking.id, 'user-2'),
    ).rejects.toThrow(ForbiddenException);

    expect(bookingsRepository.events.get('event-1')?.seatsAvailable).toBe(8);
  });

  it('throws BadRequestException when cancelling an already cancelled booking', async () => {
    const booking = await bookingsService.bookTickets('user-1', 'event-1', {
      tickets: 2,
    });
    await bookingsService.cancelBooking(booking.id, 'user-1');

    await expect(
      bookingsService.cancelBooking(booking.id, 'user-1'),
    ).rejects.toThrow(BadRequestException);

    expect(bookingsRepository.events.get('event-1')?.seatsAvailable).toBe(10);
  });

  it('throws BadRequestException when cancelling after the event has started', async () => {
    const booking = await bookingsService.bookTickets('user-1', 'event-1', {
      tickets: 2,
    });

    // Simulate event start time passing
    const event = bookingsRepository.events.get('event-1')!;
    bookingsRepository.events.set('event-1', {
      ...event,
      eventDate: new Date(Date.now() - 1000),
    });

    await expect(
      bookingsService.cancelBooking(booking.id, 'user-1'),
    ).rejects.toThrow(BadRequestException);

    expect(bookingsRepository.events.get('event-1')?.seatsAvailable).toBe(8);
  });

  it('throws NotFoundException when cancelling a missing booking', async () => {
    await expect(
      bookingsService.cancelBooking('missing-booking', 'user-1'),
    ).rejects.toThrow(NotFoundException);
  });
});
