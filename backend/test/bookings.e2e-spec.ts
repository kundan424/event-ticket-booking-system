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
