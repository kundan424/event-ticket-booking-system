import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { CreateEventDto } from './dto/create-event.dto';
import { SearchEventsDto } from './dto/search-events.dto';
import { EventRecord, EventsRepository } from './events.repository';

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
}
