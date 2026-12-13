import { Injectable } from '@nestjs/common';
import { Event, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDate: Date;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export interface UpdateEventData {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  eventDate?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

/**
 * Data access layer for events, converting Prisma Decimal prices into plain numbers.
 */
@Injectable()
export class EventsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Looks up a single event by its unique UUID.
   */
  async findById(id: string): Promise<EventRecord | null> {
    const event = await this.prisma.event.findUnique({ where: { id } });
    return event ? this.toRecord(event) : null;
  }

  /**
   * Looks up a single event by its unique eventCode.
   */
  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    const event = await this.prisma.event.findUnique({ where: { eventCode } });
    return event ? this.toRecord(event) : null;
  }

  /**
   * Persists a new event record in PostgreSQL.
   */
  async create(data: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    eventDate: Date;
    ticketPrice: number;
    seatsAvailable: number;
  }): Promise<EventRecord> {
    const created = await this.prisma.event.create({ data });
    return this.toRecord(created);
  }

  /**
   * Returns all events scheduled strictly after the given reference timestamp,
   * ordered from soonest to latest.
   */
  async findUpcoming(referenceDate: Date): Promise<EventRecord[]> {
    const rows = await this.prisma.event.findMany({
      where: {
        eventDate: { gt: referenceDate },
      },
      orderBy: { eventDate: 'asc' },
    });
    return rows.map((row) => this.toRecord(row));
  }

  /**
   * Filters events dynamically using any combination of text, date, and price criteria.
   */
  async search(filters: EventSearchFilters): Promise<EventRecord[]> {
    const where: Prisma.EventWhereInput = {};

    if (filters.name) {
      where.name = { contains: filters.name, mode: 'insensitive' };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue, mode: 'insensitive' };
    }
    if (filters.category) {
      where.category = { contains: filters.category, mode: 'insensitive' };
    }
    if (filters.startDate || filters.endDate) {
      where.eventDate = {
        ...(filters.startDate ? { gte: filters.startDate } : {}),
        ...(filters.endDate ? { lte: filters.endDate } : {}),
      };
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
      };
    }

    const rows = await this.prisma.event.findMany({
      where,
      orderBy: { eventDate: 'asc' },
    });
    return rows.map((row) => this.toRecord(row));
  }

  /**
   * Updates only the supplied fields of an existing event.
   */
  async update(id: string, data: UpdateEventData): Promise<EventRecord> {
    const updated = await this.prisma.event.update({
      where: { id },
      data,
    });
    return this.toRecord(updated);
  }

  /**
   * Removes an event record from PostgreSQL by ID.
   */
  async delete(id: string): Promise<void> {
    await this.prisma.event.delete({ where: { id } });
  }

  /**
   * Atomically increases seatsAvailable using Prisma's increment operator.
   */
  async addSeats(id: string, seats: number): Promise<EventRecord> {
    const updated = await this.prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
    return this.toRecord(updated);
  }

  private toRecord(event: Event): EventRecord {
    return {
      ...event,
      ticketPrice: Number(event.ticketPrice),
    };
  }
}
