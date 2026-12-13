import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { Role } from './../src/generated/prisma/enums';
import { PrismaService } from './../src/prisma/prisma.service';

describe('EventsController (e2e) - create & upcoming', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let userToken: string;
  let adminToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    // Register a regular USER via API
    const userRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Regular User',
        email: 'user@example.com',
        password: 'password123',
      })
      .expect(201);
    userToken = userRes.body.accessToken as string;

    // Seed an ADMIN account directly and log in via API
    const adminHash = await bcrypt.hash('adminpass123', 10);
    await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@example.com',
        passwordHash: adminHash,
        role: Role.ADMIN,
      },
    });
    const adminLoginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'adminpass123',
      })
      .expect(200);
    adminToken = adminLoginRes.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /api/events requires authentication (401) and ADMIN role (403)', async () => {
    const payload = {
      eventCode: 'CONF-001',
      name: 'Tech Summit',
      venue: 'Convention Center',
      category: 'conference',
      eventDate: new Date(Date.now() + 86_400_000).toISOString(),
      ticketPrice: 99.5,
      seatsAvailable: 200,
    };

    await request(app.getHttpServer())
      .post('/api/events')
      .send(payload)
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(payload)
      .expect(403);
  });

  it('POST /api/events creates an event for ADMIN and rejects duplicate eventCode with 409', async () => {
    const eventDate = new Date(Date.now() + 86_400_000).toISOString();
    const payload = {
      eventCode: 'CONF-001',
      name: 'Tech Summit',
      venue: 'Convention Center',
      category: 'conference',
      eventDate,
      ticketPrice: 99.5,
      seatsAvailable: 200,
    };

    const createRes = await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload)
      .expect(201);

    expect(createRes.body).toMatchObject({
      id: expect.any(String),
      eventCode: 'CONF-001',
      name: 'Tech Summit',
      venue: 'Convention Center',
      category: 'conference',
      ticketPrice: 99.5,
      seatsAvailable: 200,
    });

    await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...payload,
        name: 'Duplicate Code Event',
      })
      .expect(409);
  });

  it('POST /api/events returns 400 for invalid fields or non-integer seats', async () => {
    await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: '',
        name: 'Invalid Event',
        venue: 'Hall',
        category: 'concert',
        eventDate: 'not-a-date',
        ticketPrice: -10,
        seatsAvailable: 12.5,
      })
      .expect(400);
  });

  it('GET /api/events requires auth and returns only upcoming events ordered by date', async () => {
    await request(app.getHttpServer()).get('/api/events').expect(401);

    // Seed one past event and two upcoming events
    await prisma.event.createMany({
      data: [
        {
          eventCode: 'PAST-01',
          name: 'Past Concert',
          venue: 'Old Stage',
          category: 'concert',
          eventDate: new Date(Date.now() - 86_400_000),
          ticketPrice: 40,
          seatsAvailable: 20,
        },
        {
          eventCode: 'UP-02',
          name: 'Later Sports',
          venue: 'Stadium',
          category: 'sports',
          eventDate: new Date(Date.now() + 172_800_000),
          ticketPrice: 60,
          seatsAvailable: 50,
        },
        {
          eventCode: 'UP-01',
          name: 'Sooner Theatre',
          venue: 'Grand Theatre',
          category: 'theatre',
          eventDate: new Date(Date.now() + 86_400_000),
          ticketPrice: 30,
          seatsAvailable: 35,
        },
      ],
    });

    const res = await request(app.getHttpServer())
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'UP-01',
      'UP-02',
    ]);
  });
});

describe('EventsController (e2e) - search', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let userToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const userRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Searcher',
        email: 'searcher@example.com',
        password: 'password123',
      })
      .expect(201);
    userToken = userRes.body.accessToken as string;

    await prisma.event.createMany({
      data: [
        {
          eventCode: 'SRCH-1',
          name: 'Symphony Gala',
          venue: 'Royal Hall',
          category: 'concert',
          eventDate: new Date('2027-06-10T19:00:00.000Z'),
          ticketPrice: 120,
          seatsAvailable: 60,
        },
        {
          eventCode: 'SRCH-2',
          name: 'Jazz Night',
          venue: 'Blue Note Club',
          category: 'concert',
          eventDate: new Date('2027-07-15T20:00:00.000Z'),
          ticketPrice: 45,
          seatsAvailable: 40,
        },
        {
          eventCode: 'SRCH-3',
          name: 'AI Dev Summit',
          venue: 'Royal Convention Center',
          category: 'conference',
          eventDate: new Date('2027-08-20T09:00:00.000Z'),
          ticketPrice: 250,
          seatsAvailable: 150,
        },
      ],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/events/search requires authentication (401)', async () => {
    await request(app.getHttpServer())
      .get('/api/events/search?name=Jazz')
      .expect(401);
  });

  it('GET /api/events/search filters by name, venue, category, date range, and price range', async () => {
    const byName = await request(app.getHttpServer())
      .get('/api/events/search')
      .query({ name: 'jazz' })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(byName.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'SRCH-2',
    ]);

    const byVenueAndPrice = await request(app.getHttpServer())
      .get('/api/events/search')
      .query({ venue: 'royal', minPrice: 100, maxPrice: 200 })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(
      byVenueAndPrice.body.map((e: { eventCode: string }) => e.eventCode),
    ).toEqual(['SRCH-1']);

    const byCategoryAndDates = await request(app.getHttpServer())
      .get('/api/events/search')
      .query({
        category: 'CONFERENCE',
        startDate: '2027-08-01T00:00:00.000Z',
        endDate: '2027-08-31T23:59:59.000Z',
      })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(
      byCategoryAndDates.body.map((e: { eventCode: string }) => e.eventCode),
    ).toEqual(['SRCH-3']);
  });

  it('GET /api/events/search returns 400 for invalid ranges or non-numeric prices', async () => {
    await request(app.getHttpServer())
      .get('/api/events/search')
      .query({ minPrice: 'not-a-number' })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/events/search')
      .query({ minPrice: 200, maxPrice: 50 })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/events/search')
      .query({
        startDate: '2027-09-01T00:00:00.000Z',
        endDate: '2027-08-01T00:00:00.000Z',
      })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(400);
  });
});

describe('EventsController (e2e) - update, delete & add-seats', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let userToken: string;
  let adminToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const userRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Regular User',
        email: 'user@example.com',
        password: 'password123',
      })
      .expect(201);
    userToken = userRes.body.accessToken as string;

    const adminHash = await bcrypt.hash('adminpass123', 10);
    await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@example.com',
        passwordHash: adminHash,
        role: Role.ADMIN,
      },
    });
    const adminLoginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'adminpass123',
      })
      .expect(200);
    adminToken = adminLoginRes.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('PUT /api/events/:id requires authentication (401) and ADMIN role (403)', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'UPD-AUTH',
        name: 'Auth Test Event',
        venue: 'Main Hall',
        category: 'conference',
        eventDate: new Date('2027-09-10T10:00:00.000Z'),
        ticketPrice: 50,
        seatsAvailable: 100,
      },
    });

    await request(app.getHttpServer())
      .put(`/api/events/${event.id}`)
      .send({ name: 'Hacked Title' })
      .expect(401);

    await request(app.getHttpServer())
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'User Edit Attempt' })
      .expect(403);
  });

  it('PUT /api/events/:id updates details for ADMIN, allows keeping own code, and rejects duplicate code (409)', async () => {
    const first = await prisma.event.create({
      data: {
        eventCode: 'UPD-001',
        name: 'Original Concert',
        venue: 'Old Venue',
        category: 'concert',
        eventDate: new Date('2027-09-15T19:00:00.000Z'),
        ticketPrice: 60,
        seatsAvailable: 120,
      },
    });
    const second = await prisma.event.create({
      data: {
        eventCode: 'UPD-002',
        name: 'Second Event',
        venue: 'Side Hall',
        category: 'theatre',
        eventDate: new Date('2027-10-01T18:00:00.000Z'),
        ticketPrice: 45,
        seatsAvailable: 80,
      },
    });

    const partialRes = await request(app.getHttpServer())
      .put(`/api/events/${first.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UPD-001',
        name: 'Updated Concert',
        venue: 'Grand Hall',
        ticketPrice: 75.5,
      })
      .expect(200);

    expect(partialRes.body).toMatchObject({
      id: first.id,
      eventCode: 'UPD-001',
      name: 'Updated Concert',
      venue: 'Grand Hall',
      category: 'concert',
      ticketPrice: 75.5,
      seatsAvailable: 120,
    });

    await request(app.getHttpServer())
      .put(`/api/events/${first.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: second.eventCode })
      .expect(409);

    const unchanged = await prisma.event.findUnique({
      where: { id: first.id },
    });
    expect(unchanged?.eventCode).toBe('UPD-001');
  });

  it('PUT /api/events/:id returns 404 for unknown id and 400 for invalid fields', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'UPD-VAL',
        name: 'Validation Event',
        venue: 'Room 1',
        category: 'sports',
        eventDate: new Date('2027-11-01T15:00:00.000Z'),
        ticketPrice: 30,
        seatsAvailable: 50,
      },
    });

    await request(app.getHttpServer())
      .put('/api/events/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Missing Event' })
      .expect(404);

    await request(app.getHttpServer())
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '',
        ticketPrice: -5,
        seatsAvailable: 10.5,
      })
      .expect(400);

    await request(app.getHttpServer())
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ unknownField: 'disallowed' })
      .expect(400);
  });

  it('DELETE /api/events/:id requires auth (401) and ADMIN role (403), deletes event, and returns 404 when missing', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'DEL-001',
        name: 'Delete Me',
        venue: 'Arena',
        category: 'concert',
        eventDate: new Date('2027-12-01T20:00:00.000Z'),
        ticketPrice: 80,
        seatsAvailable: 90,
      },
    });

    await request(app.getHttpServer())
      .delete(`/api/events/${event.id}`)
      .expect(401);

    await request(app.getHttpServer())
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const deleted = await prisma.event.findUnique({ where: { id: event.id } });
    expect(deleted).toBeNull();

    await request(app.getHttpServer())
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });

  it('POST /api/events/:id/add-seats requires auth (401) and ADMIN role (403)', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'SEAT-AUTH',
        name: 'Seat Auth Event',
        venue: 'Theater',
        category: 'theatre',
        eventDate: new Date('2027-12-10T18:00:00.000Z'),
        ticketPrice: 55,
        seatsAvailable: 40,
      },
    });

    await request(app.getHttpServer())
      .post(`/api/events/${event.id}/add-seats`)
      .send({ seats: 50 })
      .expect(401);

    await request(app.getHttpServer())
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 })
      .expect(403);
  });

  it('POST /api/events/:id/add-seats increments seats for ADMIN and validates input and existence', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'SEAT-001',
        name: 'Expandable Event',
        venue: 'Stadium',
        category: 'sports',
        eventDate: new Date('2027-12-15T17:00:00.000Z'),
        ticketPrice: 90,
        seatsAvailable: 100,
      },
    });

    const addRes = await request(app.getHttpServer())
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 })
      .expect(200);

    expect(addRes.body).toMatchObject({
      id: event.id,
      seatsAvailable: 150,
    });

    const inDb = await prisma.event.findUnique({ where: { id: event.id } });
    expect(inDb?.seatsAvailable).toBe(150);

    // Reject 0, negative, float, string, and missing seats without altering seatsAvailable
    for (const invalidBody of [
      { seats: 0 },
      { seats: -10 },
      { seats: 12.5 },
      { seats: '50' },
      {},
    ]) {
      await request(app.getHttpServer())
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidBody)
        .expect(400);
    }

    const unchanged = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(unchanged?.seatsAvailable).toBe(150);

    await request(app.getHttpServer())
      .post('/api/events/00000000-0000-0000-0000-000000000000/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 25 })
      .expect(404);
  });
});
