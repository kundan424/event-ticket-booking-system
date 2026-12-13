import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { BookingRecord } from './bookings.repository';
import { BookingsService } from './bookings.service';
import { BookTicketsDto } from './dto/book-tickets.dto';

/**
 * Protected booking endpoints under /api/events/:id/book and /api/bookings/*.
 */
@Controller()
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  /**
   * Books one or more tickets for an upcoming event for the logged-in user.
   */
  @Post('events/:id/book')
  bookTickets(
    @Param('id') eventId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: BookTicketsDto,
  ): Promise<BookingRecord> {
    return this.bookingsService.bookTickets(user.userId, eventId, dto);
  }
}
