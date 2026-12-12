import { Controller, Get, INestApplication, UseGuards } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types';
import { configureApp } from './../src/app.setup';
import { AuthModule } from './../src/auth/auth.module';
import {
  type AuthenticatedUser,
  CurrentUser,
} from './../src/auth/decorators/current-user.decorator';
import { Roles } from './../src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from './../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from './../src/auth/guards/roles.guard';
import { Role } from './../src/generated/prisma/enums';
import { PrismaModule } from './../src/prisma/prisma.module';
import { PrismaService } from './../src/prisma/prisma.service';

/**
 * Test-only controller to verify JwtAuthGuard, RolesGuard, and @CurrentUser
 * through the real NestJS HTTP pipeline without exposing dummy production routes.
 */
@Controller('test-protected')
class TestProtectedController {
  @UseGuards(JwtAuthGuard)
  @Get('user')
  getUserProfile(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin')
  getAdminResource(@CurrentUser() user: AuthenticatedUser) {
    return { message: 'admin access granted', user };
  }
}

describe('Auth Guards & Role Authorization (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [PrismaModule, AuthModule],
      controllers: [TestProtectedController],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects requests without a Bearer token with 401 Unauthorized', async () => {
    await request(app.getHttpServer()).get('/api/test-protected/user').expect(401);
    await request(app.getHttpServer())
      .get('/api/test-protected/admin')
      .expect(401);
  });

  it('rejects requests with an invalid token with 401 Unauthorized', async () => {
    await request(app.getHttpServer())
      .get('/api/test-protected/user')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .expect(401);
  });

  it('allows USER on authenticated route and returns 403 Forbidden on ADMIN-only route', async () => {
    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Regular User',
        email: 'user@example.com',
        password: 'password123',
      })
      .expect(201);

    const userToken = registerRes.body.accessToken as string;

    const profileRes = await request(app.getHttpServer())
      .get('/api/test-protected/user')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(profileRes.body).toEqual({
      userId: registerRes.body.user.id,
      email: 'user@example.com',
      role: 'USER',
    });

    await request(app.getHttpServer())
      .get('/api/test-protected/admin')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
  });

  it('allows ADMIN user to access ADMIN-only route', async () => {
    const passwordHash = await bcrypt.hash('adminpass123', 10);
    await prisma.user.create({
      data: {
        name: 'Site Admin',
        email: 'admin@example.com',
        passwordHash,
        role: Role.ADMIN,
      },
    });

    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'adminpass123',
      })
      .expect(200);

    const adminToken = loginRes.body.accessToken as string;

    const adminRes = await request(app.getHttpServer())
      .get('/api/test-protected/admin')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(adminRes.body).toEqual({
      message: 'admin access granted',
      user: {
        userId: loginRes.body.user.id,
        email: 'admin@example.com',
        role: 'ADMIN',
      },
    });
  });
});
