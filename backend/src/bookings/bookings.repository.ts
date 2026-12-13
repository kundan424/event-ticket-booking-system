import {
  BadRequestException,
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
