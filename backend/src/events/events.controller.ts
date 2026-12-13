import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Role } from '../generated/prisma/enums';
import { AddSeatsDto } from './dto/add-seats.dto';
import { CreateEventDto } from './dto/create-event.dto';
import { SearchEventsDto } from './dto/search-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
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

  /**
   * Updates an event's details (Admin only).
   */
  @Put(':id')
  @Roles(Role.ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEventDto,
  ): Promise<EventRecord> {
    return this.eventsService.update(id, dto);
  }

  /**
   * Deletes an event by ID (Admin only).
   */
  @Delete(':id')
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string): Promise<void> {
    return this.eventsService.remove(id);
  }

  /**
   * Adds seats to an existing event (Admin only).
   */
  @Post(':id/add-seats')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.ADMIN)
  addSeats(
    @Param('id') id: string,
    @Body() dto: AddSeatsDto,
  ): Promise<EventRecord> {
    return this.eventsService.addSeats(id, dto);
  }
}
