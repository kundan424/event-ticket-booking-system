import { BadRequestException, Injectable } from '@nestjs/common';
import { BookingRecord, BookingsRepository } from './bookings.repository';
import { BookTicketsDto } from './dto/book-tickets.dto';

/**
 * Business logic layer for ticket bookings and cancellations.
 */
@Injectable()
export class BookingsService {
  constructor(private readonly bookingsRepository: BookingsRepository) {}

  /**
   * Validates ticket count as a positive whole number and books tickets atomically.
   */
  async bookTickets(
    userId: string,
    eventId: string,
    dto: BookTicketsDto,
  ): Promise<BookingRecord> {
    if (!Number.isInteger(dto.tickets) || dto.tickets < 1) {
      throw new BadRequestException(
        'tickets must be a whole number of at least 1',
      );
    }

    return this.bookingsRepository.bookTickets({
      userId,
      eventId,
      tickets: dto.tickets,
      now: new Date(),
    });
  }

  /**
   * Returns all bookings created by the currently logged-in user.
   */
  async findMyBookings(userId: string): Promise<BookingRecord[]> {
    return this.bookingsRepository.findByUserId(userId);
  }

  /**
   * Cancels an upcoming booking owned by the logged-in user and restores seats.
   */
  async cancelBooking(
    bookingId: string,
    userId: string,
  ): Promise<BookingRecord> {
    return this.bookingsRepository.cancelBooking({
      bookingId,
      userId,
      now: new Date(),
    });
  }
}
