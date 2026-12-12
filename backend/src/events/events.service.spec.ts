import { ConflictException } from '@nestjs/common';
import { EventsRepository, EventRecord } from './events.repository';
import { EventsService } from './events.service';

/**
 * In-memory fake repository to test EventsService rules without a live database.
 */
class InMemoryEventsRepository implements Pick<
  EventsRepository,
  'findByEventCode' | 'create' | 'findUpcoming'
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
