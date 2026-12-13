import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Booking, BookingStatus, Event } from '../generated/prisma/client';
import { EventRecord } from '../events/events.repository';
import { PrismaService } from '../prisma/prisma.service';

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  updatedAt: Date;
  event: EventRecord;
}

/**
 * Data access layer for bookings, using database transactions to keep
 * seat counts and booking records consistent under concurrent requests.
 */
@Injectable()
export class BookingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Atomically verifies event timing and seat count, deducts seats,
   * and creates a CONFIRMED booking with the current ticketPrice snapshot.
   */
  async bookTickets(params: {
    userId: string;
    eventId: string;
    tickets: number;
    now: Date;
  }): Promise<BookingRecord> {
    return this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: params.eventId },
      });
      if (!event) {
        throw new NotFoundException(
          `Event with id "${params.eventId}" not found`,
        );
      }

      if (event.eventDate.getTime() <= params.now.getTime()) {
        throw new BadRequestException('Cannot book tickets for a past event');
      }

      // Conditional update ensures PostgreSQL row locking prevents overselling
      // when multiple requests try to claim the remaining seats at the same time.
      const updated = await tx.event.updateMany({
        where: {
          id: params.eventId,
          eventDate: { gt: params.now },
          seatsAvailable: { gte: params.tickets },
        },
        data: {
          seatsAvailable: { decrement: params.tickets },
        },
      });

      if (updated.count === 0) {
        throw new BadRequestException('Not enough seats available');
      }

      // Capture total price using the ticket price at the moment of booking
      const totalPrice = Number(
        (Number(event.ticketPrice) * params.tickets).toFixed(2),
      );

      const booking = await tx.booking.create({
        data: {
          userId: params.userId,
          eventId: params.eventId,
          tickets: params.tickets,
          totalPrice,
          status: BookingStatus.CONFIRMED,
        },
        include: { event: true },
      });

      return this.toRecord(booking);
    });
  }

  /**
   * Lists all bookings belonging to a user with event details, newest first.
   */
  async findByUserId(userId: string): Promise<BookingRecord[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
    return rows.map((row) => this.toRecord(row));
  }

  /**
   * Atomically verifies ownership, event start time, and CONFIRMED status,
   * marks the booking CANCELLED, and restores its tickets to seatsAvailable.
   */
  async cancelBooking(params: {
    bookingId: string;
    userId: string;
    now: Date;
  }): Promise<BookingRecord> {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: params.bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new NotFoundException(
          `Booking with id "${params.bookingId}" not found`,
        );
      }

      if (booking.userId !== params.userId) {
        throw new ForbiddenException('You can only cancel your own booking');
      }

      if (booking.status === BookingStatus.CANCELLED) {
        throw new BadRequestException('Booking is already cancelled');
      }

      if (booking.event.eventDate.getTime() <= params.now.getTime()) {
        throw new BadRequestException(
          'Cannot cancel a booking after the event has started',
        );
      }

      // Conditional status flip prevents concurrent requests from restoring seats twice
      const flipped = await tx.booking.updateMany({
        where: {
          id: params.bookingId,
          status: BookingStatus.CONFIRMED,
        },
        data: {
          status: BookingStatus.CANCELLED,
        },
      });

      if (flipped.count === 0) {
        throw new BadRequestException('Booking is already cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          seatsAvailable: { increment: booking.tickets },
        },
      });

      const updatedBooking = await tx.booking.findUniqueOrThrow({
        where: { id: params.bookingId },
        include: { event: true },
      });

      return this.toRecord(updatedBooking);
    });
  }

  private toRecord(booking: Booking & { event: Event }): BookingRecord {
    return {
      ...booking,
      totalPrice: Number(booking.totalPrice),
      event: {
        ...booking.event,
        ticketPrice: Number(booking.event.ticketPrice),
      },
    };
  }
}
