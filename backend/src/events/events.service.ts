import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AddSeatsDto } from './dto/add-seats.dto';
import { CreateEventDto } from './dto/create-event.dto';
import { SearchEventsDto } from './dto/search-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import {
  EventRecord,
  EventsRepository,
  UpdateEventData,
} from './events.repository';

/**
 * Business logic layer for managing and querying events.
 */
@Injectable()
export class EventsService {
  constructor(private readonly eventsRepository: EventsRepository) {}

  /**
   * Creates a new event after verifying its eventCode is unique.
   */
  async create(dto: CreateEventDto): Promise<EventRecord> {
    const eventCode = dto.eventCode.trim();
    const existing = await this.eventsRepository.findByEventCode(eventCode);
    if (existing) {
      throw new ConflictException(
        `An event with code "${eventCode}" already exists`,
      );
    }

    return this.eventsRepository.create({
      eventCode,
      name: dto.name.trim(),
      venue: dto.venue.trim(),
      category: dto.category.trim(),
      eventDate: new Date(dto.eventDate),
      ticketPrice: dto.ticketPrice,
      seatsAvailable: dto.seatsAvailable,
    });
  }

  /**
   * Lists all events whose scheduled date/time has not passed yet.
   */
  async findUpcoming(): Promise<EventRecord[]> {
    return this.eventsRepository.findUpcoming(new Date());
  }

  /**
   * Validates range boundaries and searches events by name, venue, category,
   * date range, and price range.
   */
  async search(dto: SearchEventsDto): Promise<EventRecord[]> {
    const startDate = dto.startDate ? new Date(dto.startDate) : undefined;
    const endDate = dto.endDate ? new Date(dto.endDate) : undefined;

    if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
      throw new BadRequestException(
        'startDate must be earlier than or equal to endDate',
      );
    }

    if (
      dto.minPrice !== undefined &&
      dto.maxPrice !== undefined &&
      dto.minPrice > dto.maxPrice
    ) {
      throw new BadRequestException(
        'minPrice must be less than or equal to maxPrice',
      );
    }

    return this.eventsRepository.search({
      name: dto.name?.trim(),
      venue: dto.venue?.trim(),
      category: dto.category?.trim(),
      startDate,
      endDate,
      minPrice: dto.minPrice,
      maxPrice: dto.maxPrice,
    });
  }

  /**
   * Updates an event's fields after checking it exists and any new eventCode is unique.
   */
  async update(id: string, dto: UpdateEventDto): Promise<EventRecord> {
    const existing = await this.findExistingOrThrow(id);
    const data: UpdateEventData = {};

    if (dto.eventCode !== undefined) {
      const trimmedCode = dto.eventCode.trim();
      // Only check uniqueness if the eventCode actually changed to a different value
      if (trimmedCode !== existing.eventCode) {
        const conflict =
          await this.eventsRepository.findByEventCode(trimmedCode);
        if (conflict) {
          throw new ConflictException(
            `An event with code "${trimmedCode}" already exists`,
          );
        }
      }
      data.eventCode = trimmedCode;
    }

    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }
    if (dto.venue !== undefined) {
      data.venue = dto.venue.trim();
    }
    if (dto.category !== undefined) {
      data.category = dto.category.trim();
    }
    if (dto.eventDate !== undefined) {
      data.eventDate = new Date(dto.eventDate);
    }
    if (dto.ticketPrice !== undefined) {
      data.ticketPrice = dto.ticketPrice;
    }
    if (dto.seatsAvailable !== undefined) {
      data.seatsAvailable = dto.seatsAvailable;
    }

    return this.eventsRepository.update(id, data);
  }

  /**
   * Deletes an event after verifying it exists.
   */
  async remove(id: string): Promise<void> {
    await this.findExistingOrThrow(id);
    await this.eventsRepository.delete(id);
  }

  /**
   * Adds a positive whole number of seats to an existing event.
   */
  async addSeats(id: string, dto: AddSeatsDto): Promise<EventRecord> {
    if (!Number.isInteger(dto.seats) || dto.seats < 1) {
      throw new BadRequestException(
        'seats must be a whole number of at least 1',
      );
    }

    await this.findExistingOrThrow(id);
    return this.eventsRepository.addSeats(id, dto.seats);
  }

  private async findExistingOrThrow(id: string): Promise<EventRecord> {
    const existing = await this.eventsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Event with id "${id}" not found`);
    }
    return existing;
  }
}
