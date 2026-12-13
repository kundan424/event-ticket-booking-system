import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { Role } from './../src/generated/prisma/enums';
import { PrismaService } from './../src/prisma/prisma.service';

describe('BookingsController (e2e) - book', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let userToken: string;
  let secondUserToken: string;
  let adminToken: string;
  let userId: string;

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
        name: 'Booking User',
        email: 'booker@example.com',
        password: 'password123',
      })
      .expect(201);
    userToken = userRes.body.accessToken as string;
    userId = userRes.body.user.id as string;

    const secondRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Second Booker',
        email: 'booker2@example.com',
        password: 'password123',
      })
      .expect(201);
    secondUserToken = secondRes.body.accessToken as string;

    const adminHash = await bcrypt.hash('adminpass123', 10);
    await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin-book@example.com',
        passwordHash: adminHash,
        role: Role.ADMIN,
      },
    });
    const adminLoginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'admin-book@example.com',
        password: 'adminpass123',
      })
      .expect(200);
    adminToken = adminLoginRes.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /api/events/:id/book requires authentication (401)', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'BK-AUTH',
        name: 'Auth Concert',
        venue: 'Hall',
        category: 'concert',
        eventDate: new Date(Date.now() + 86_400_000),
        ticketPrice: 50,
        seatsAvailable: 20,
      },
    });

    await request(app.getHttpServer())
      .post(`/api/events/${event.id}/book`)
      .send({ tickets: 2 })
      .expect(401);
  });

  it('POST /api/events/:id/book creates a CONFIRMED booking, snapshots totalPrice, and decrements seats', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'BK-001',
        name: 'Indie Festival',
        venue: 'Open Air Park',
        category: 'concert',
        eventDate: new Date(Date.now() + 86_400_000),
        ticketPrice: 49.99,
        seatsAvailable: 10,
      },
    });

    const bookRes = await request(app.getHttpServer())
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 })
      .expect(201);

    expect(bookRes.body).toMatchObject({
      id: expect.any(String),
      userId,
      eventId: event.id,
      tickets: 2,
      totalPrice: 99.98,
      status: 'CONFIRMED',
      bookedAt: expect.any(String),
    });

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(updatedEvent?.seatsAvailable).toBe(8);

    // Price snapshot in the booking must remain 99.98 even if Admin changes ticketPrice later
    await request(app.getHttpServer())
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 120 })
      .expect(200);

    const savedBooking = await prisma.booking.findUnique({
      where: { id: bookRes.body.id as string },
    });
    expect(Number(savedBooking?.totalPrice)).toBe(99.98);
  });

  it('POST /api/events/:id/book rejects invalid ticket counts and overselling without changing seats', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'BK-VAL',
        name: 'Limited Show',
        venue: 'Small Club',
        category: 'theatre',
        eventDate: new Date(Date.now() + 86_400_000),
        ticketPrice: 35,
        seatsAvailable: 4,
      },
    });

    for (const invalidBody of [
      { tickets: 0 },
      { tickets: -1 },
      { tickets: 1.5 },
      { tickets: '2' },
      {},
      { tickets: 5 },
    ]) {
      await request(app.getHttpServer())
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(invalidBody)
        .expect(400);
    }

    const unchanged = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(unchanged?.seatsAvailable).toBe(4);
  });

  it('POST /api/events/:id/book rejects past events (400) and missing events (404)', async () => {
    const pastEvent = await prisma.event.create({
      data: {
        eventCode: 'BK-PAST',
        name: 'Past Event',
        venue: 'Old Arena',
        category: 'sports',
        eventDate: new Date(Date.now() - 60_000),
        ticketPrice: 40,
        seatsAvailable: 15,
      },
    });

    await request(app.getHttpServer())
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 })
      .expect(400);

    const unchanged = await prisma.event.findUnique({
      where: { id: pastEvent.id },
    });
    expect(unchanged?.seatsAvailable).toBe(15);

    await request(app.getHttpServer())
      .post('/api/events/00000000-0000-0000-0000-000000000000/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 })
      .expect(404);
  });

  it('POST /api/events/:id/book prevents overselling under concurrent requests', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'BK-RACE',
        name: 'Last Seat Show',
        venue: 'Studio',
        category: 'concert',
        eventDate: new Date(Date.now() + 86_400_000),
        ticketPrice: 60,
        seatsAvailable: 2,
      },
    });

    const [res1, res2] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 }),
      request(app.getHttpServer())
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${secondUserToken}`)
        .send({ tickets: 2 }),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 400]);

    const finalEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(finalEvent?.seatsAvailable).toBe(0);
  });
});

describe('BookingsController (e2e) - my bookings & cancel', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let userToken: string;
  let secondUserToken: string;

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
        name: 'Primary User',
        email: 'primary-cancel@example.com',
        password: 'password123',
      })
      .expect(201);
    userToken = userRes.body.accessToken as string;

    const secondRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Other User',
        email: 'other-cancel@example.com',
        password: 'password123',
      })
      .expect(201);
    secondUserToken = secondRes.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/bookings/me requires auth (401) and returns only the logged-in user bookings with event details', async () => {
    await request(app.getHttpServer()).get('/api/bookings/me').expect(401);

    const event = await prisma.event.create({
      data: {
        eventCode: 'MY-BK-1',
        name: 'Tech Conference',
        venue: 'Expo Hall',
        category: 'conference',
        eventDate: new Date(Date.now() + 86_400_000),
        ticketPrice: 75,
        seatsAvailable: 20,
      },
    });

    await request(app.getHttpServer())
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${secondUserToken}`)
      .send({ tickets: 3 })
      .expect(201);

    const myRes = await request(app.getHttpServer())
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(myRes.body).toHaveLength(1);
    expect(myRes.body[0]).toMatchObject({
      eventId: event.id,
      tickets: 2,
      totalPrice: 150,
      status: 'CONFIRMED',
      event: {
        eventCode: 'MY-BK-1',
        name: 'Tech Conference',
      },
    });
  });

  it('POST /api/bookings/:id/cancel requires auth (401), owner (403), cancels once, and restores seats', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'CAN-001',
        name: 'Theatre Play',
        venue: 'City Playhouse',
        category: 'theatre',
        eventDate: new Date(Date.now() + 86_400_000),
        ticketPrice: 40,
        seatsAvailable: 10,
      },
    });

    const bookRes = await request(app.getHttpServer())
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 })
      .expect(201);
    const bookingId = bookRes.body.id as string;

    await request(app.getHttpServer())
      .post(`/api/bookings/${bookingId}/cancel`)
      .expect(401);

    // Another user cannot cancel someone else's booking
    await request(app.getHttpServer())
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${secondUserToken}`)
      .expect(403);

    // Owner cancels successfully
    const cancelRes = await request(app.getHttpServer())
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(cancelRes.body).toMatchObject({
      id: bookingId,
      status: 'CANCELLED',
    });

    const afterCancelEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(afterCancelEvent?.seatsAvailable).toBe(10);

    // Second cancel must be rejected without adding seats again
    await request(app.getHttpServer())
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(400);

    const afterDoubleCancelEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(afterDoubleCancelEvent?.seatsAvailable).toBe(10);
  });

  it('POST /api/bookings/:id/cancel rejects cancelling after event start (400) and missing bookings (404)', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'CAN-PAST',
        name: 'Starting Soon',
        venue: 'Arena',
        category: 'sports',
        eventDate: new Date(Date.now() + 86_400_000),
        ticketPrice: 50,
        seatsAvailable: 10,
      },
    });

    const bookRes = await request(app.getHttpServer())
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 })
      .expect(201);
    const bookingId = bookRes.body.id as string;

    // Move eventDate into the past to simulate an already-started event
    await prisma.event.update({
      where: { id: event.id },
      data: { eventDate: new Date(Date.now() - 60_000) },
    });

    await request(app.getHttpServer())
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(400);

    const unchangedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(unchangedEvent?.seatsAvailable).toBe(8);

    await request(app.getHttpServer())
      .post('/api/bookings/00000000-0000-0000-0000-000000000000/cancel')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(404);
  });

  it('POST /api/bookings/:id/cancel restores seats only once under concurrent cancel requests', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'CAN-RACE',
        name: 'Concurrent Cancel Show',
        venue: 'Main Hall',
        category: 'concert',
        eventDate: new Date(Date.now() + 86_400_000),
        ticketPrice: 45,
        seatsAvailable: 10,
      },
    });

    const bookRes = await request(app.getHttpServer())
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 })
      .expect(201);
    const bookingId = bookRes.body.id as string;

    const [res1, res2] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`),
      request(app.getHttpServer())
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 400]);

    const finalEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(finalEvent?.seatsAvailable).toBe(10);
  });
});
