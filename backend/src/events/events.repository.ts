import { Injectable } from '@nestjs/common';
import { Event } from '../generated/prisma/client';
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

/**
 * Data access layer for events, converting Prisma Decimal prices into plain numbers.
 */
@Injectable()
export class EventsRepository {
  constructor(private readonly prisma: PrismaService) {}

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

  private toRecord(event: Event): EventRecord {
    return {
      ...event,
      ticketPrice: Number(event.ticketPrice),
    };
  }
}
