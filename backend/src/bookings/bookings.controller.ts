import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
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

  /**
   * Lists all bookings belonging to the currently logged-in user.
   */
  @Get('bookings/me')
  findMyBookings(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BookingRecord[]> {
    return this.bookingsService.findMyBookings(user.userId);
  }

  /**
   * Cancels a booking owned by the logged-in user before the event starts.
   */
  @Post('bookings/:id/cancel')
  @HttpCode(HttpStatus.OK)
  cancelBooking(
    @Param('id') bookingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BookingRecord> {
    return this.bookingsService.cancelBooking(bookingId, user.userId);
  }
}
