import { ConflictException, Injectable } from '@nestjs/common';
import { CreateEventDto } from './dto/create-event.dto';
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
}
