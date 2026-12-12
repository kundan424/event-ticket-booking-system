import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { PrismaService } from './../src/prisma/prisma.service';

describe('AuthController (e2e) - register', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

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
    // Clean dependent tables before each test for deterministic state
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /api/auth/register creates a USER account and returns an access token', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'secret123',
      })
      .expect(201);

    expect(response.body.accessToken).toEqual(expect.any(String));
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: 'USER',
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');

    const saved = await prisma.user.findUnique({
      where: { email: 'jane@example.com' },
    });
    expect(saved).not.toBeNull();
    expect(saved?.passwordHash).not.toBe('secret123');
  });

  it('POST /api/auth/register returns 409 when email already exists', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'secret123',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Jane Two',
        email: 'jane@example.com',
        password: 'secret456',
      })
      .expect(409);
  });

  it('POST /api/auth/register returns 400 for invalid input or disallowed role field', async () => {
    // Invalid email and short password
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: '',
        email: 'not-an-email',
        password: '123',
      })
      .expect(400);

    // Clients must not be allowed to inject a role during self-registration
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Attacker',
        email: 'attacker@example.com',
        password: 'password123',
        role: 'ADMIN',
      })
      .expect(400);
  });
});
