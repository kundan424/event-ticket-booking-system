import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Role } from '../generated/prisma/enums';
import { CreateEventDto } from './dto/create-event.dto';
import { SearchEventsDto } from './dto/search-events.dto';
import type { EventRecord } from './events.repository';
import { EventsService } from './events.service';

/**
 * Protected event endpoints under /api/events.
 * All routes require a valid JWT; mutating admin routes require Role.ADMIN.
 */
@Controller('events')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  /**
   * Creates a new event (Admin only).
   */
  @Post()
  @Roles(Role.ADMIN)
  create(@Body() dto: CreateEventDto): Promise<EventRecord> {
    return this.eventsService.create(dto);
  }

  /**
   * Lists all upcoming events sorted by date/time.
   */
  @Get()
  findUpcoming(): Promise<EventRecord[]> {
    return this.eventsService.findUpcoming();
  }

  /**
   * Searches events by optional name, venue, category, date range, and price range.
   */
  @Get('search')
  search(@Query() query: SearchEventsDto): Promise<EventRecord[]> {
    return this.eventsService.search(query);
  }
}
