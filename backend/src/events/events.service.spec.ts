import { BadRequestException, ConflictException } from '@nestjs/common';
import {
  EventsRepository,
  EventRecord,
  EventSearchFilters,
} from './events.repository';
import { EventsService } from './events.service';

/**
 * In-memory fake repository to test EventsService rules without a live database.
 */
class InMemoryEventsRepository implements Pick<
  EventsRepository,
  'findByEventCode' | 'create' | 'findUpcoming' | 'search'
> {
  private readonly events: EventRecord[] = [];

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    return (
      this.events.find((event) => event.eventCode === eventCode) ?? null
    );
  }

  async create(data: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    eventDate: Date;
    ticketPrice: number;
    seatsAvailable: number;
  }): Promise<EventRecord> {
    const now = new Date();
    const record: EventRecord = {
      id: `event-${this.events.length + 1}`,
      eventCode: data.eventCode,
      name: data.name,
      venue: data.venue,
      category: data.category,
      eventDate: data.eventDate,
      ticketPrice: data.ticketPrice,
      seatsAvailable: data.seatsAvailable,
      createdAt: now,
      updatedAt: now,
    };
    this.events.push(record);
    return record;
  }

  async findUpcoming(referenceDate: Date): Promise<EventRecord[]> {
    return this.events
      .filter((event) => event.eventDate.getTime() > referenceDate.getTime())
      .sort((a, b) => a.eventDate.getTime() - b.eventDate.getTime());
  }

  async search(filters: EventSearchFilters): Promise<EventRecord[]> {
    return this.events
      .filter((event) => {
        if (
          filters.name &&
          !event.name.toLowerCase().includes(filters.name.toLowerCase())
        ) {
          return false;
        }
        if (
          filters.venue &&
          !event.venue.toLowerCase().includes(filters.venue.toLowerCase())
        ) {
          return false;
        }
        if (
          filters.category &&
          !event.category.toLowerCase().includes(filters.category.toLowerCase())
        ) {
          return false;
        }
        if (
          filters.startDate &&
          event.eventDate.getTime() < filters.startDate.getTime()
        ) {
          return false;
        }
        if (
          filters.endDate &&
          event.eventDate.getTime() > filters.endDate.getTime()
        ) {
          return false;
        }
        if (
          filters.minPrice !== undefined &&
          event.ticketPrice < filters.minPrice
        ) {
          return false;
        }
        if (
          filters.maxPrice !== undefined &&
          event.ticketPrice > filters.maxPrice
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.eventDate.getTime() - b.eventDate.getTime());
  }
}

describe('EventsService - create & findUpcoming', () => {
  let eventsService: EventsService;
  let eventsRepository: InMemoryEventsRepository;

  beforeEach(() => {
    eventsRepository = new InMemoryEventsRepository();
    eventsService = new EventsService(
      eventsRepository as unknown as EventsRepository,
    );
  });

  it('creates an event with trimmed fields and unique eventCode', async () => {
    const futureDate = new Date(Date.now() + 86_400_000).toISOString();

    const created = await eventsService.create({
      eventCode: '  EVT-101  ',
      name: '  Rock Night  ',
      venue: '  City Arena  ',
      category: '  concert  ',
      eventDate: futureDate,
      ticketPrice: 75.5,
      seatsAvailable: 120,
    });

    expect(created).toEqual({
      id: 'event-1',
      eventCode: 'EVT-101',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      eventDate: new Date(futureDate),
      ticketPrice: 75.5,
      seatsAvailable: 120,
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
    });
  });

  it('throws ConflictException when creating an event with a duplicate eventCode', async () => {
    const futureDate = new Date(Date.now() + 86_400_000).toISOString();

    await eventsService.create({
      eventCode: 'EVT-101',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      eventDate: futureDate,
      ticketPrice: 50,
      seatsAvailable: 100,
    });

    await expect(
      eventsService.create({
        eventCode: 'EVT-101',
        name: 'Jazz Evening',
        venue: 'Main Hall',
        category: 'concert',
        eventDate: futureDate,
        ticketPrice: 60,
        seatsAvailable: 80,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('returns only upcoming events sorted chronologically', async () => {
    const pastDate = new Date(Date.now() - 86_400_000);
    const laterDate = new Date(Date.now() + 172_800_000);
    const soonerDate = new Date(Date.now() + 86_400_000);

    await eventsRepository.create({
      eventCode: 'PAST-1',
      name: 'Old Event',
      venue: 'Old Venue',
      category: 'theatre',
      eventDate: pastDate,
      ticketPrice: 20,
      seatsAvailable: 10,
    });
    await eventsRepository.create({
      eventCode: 'FUT-2',
      name: 'Later Event',
      venue: 'Hall B',
      category: 'conference',
      eventDate: laterDate,
      ticketPrice: 100,
      seatsAvailable: 50,
    });
    await eventsRepository.create({
      eventCode: 'FUT-1',
      name: 'Sooner Event',
      venue: 'Hall A',
      category: 'sports',
      eventDate: soonerDate,
      ticketPrice: 40,
      seatsAvailable: 30,
    });

    const upcoming = await eventsService.findUpcoming();

    expect(upcoming.map((event) => event.eventCode)).toEqual([
      'FUT-1',
      'FUT-2',
    ]);
  });
});

describe('EventsService - search', () => {
  let eventsService: EventsService;
  let eventsRepository: InMemoryEventsRepository;

  beforeEach(async () => {
    eventsRepository = new InMemoryEventsRepository();
    eventsService = new EventsService(
      eventsRepository as unknown as EventsRepository,
    );

    await eventsRepository.create({
      eventCode: 'CON-1',
      name: 'Indie Rock Night',
      venue: 'Metro Arena',
      category: 'concert',
      eventDate: new Date('2027-03-10T19:00:00.000Z'),
      ticketPrice: 45,
      seatsAvailable: 100,
    });
    await eventsRepository.create({
      eventCode: 'CONF-1',
      name: 'Cloud Architecture Conf',
      venue: 'Tech Hub',
      category: 'conference',
      eventDate: new Date('2027-04-15T09:00:00.000Z'),
      ticketPrice: 150,
      seatsAvailable: 200,
    });
    await eventsRepository.create({
      eventCode: 'SPT-1',
      name: 'City Derby Finals',
      venue: 'Metro Stadium',
      category: 'sports',
      eventDate: new Date('2027-05-20T18:00:00.000Z'),
      ticketPrice: 80,
      seatsAvailable: 500,
    });
  });

  it('filters events by name, venue, category, date range, and price range', async () => {
    const byName = await eventsService.search({ name: 'rock' });
    expect(byName.map((e) => e.eventCode)).toEqual(['CON-1']);

    const byVenue = await eventsService.search({ venue: 'metro' });
    expect(byVenue.map((e) => e.eventCode)).toEqual(['CON-1', 'SPT-1']);

    const byCategoryAndPrice = await eventsService.search({
      category: 'SPORTS',
      minPrice: 50,
      maxPrice: 100,
    });
    expect(byCategoryAndPrice.map((e) => e.eventCode)).toEqual(['SPT-1']);

    const byDateRange = await eventsService.search({
      startDate: '2027-04-01T00:00:00.000Z',
      endDate: '2027-04-30T23:59:59.000Z',
    });
    expect(byDateRange.map((e) => e.eventCode)).toEqual(['CONF-1']);
  });

  it('throws BadRequestException when startDate is after endDate or minPrice exceeds maxPrice', async () => {
    await expect(
      eventsService.search({
        startDate: '2027-05-01T00:00:00.000Z',
        endDate: '2027-04-01T00:00:00.000Z',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      eventsService.search({
        minPrice: 200,
        maxPrice: 50,
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
