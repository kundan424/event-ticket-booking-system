import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { PrismaClient, Role } from '../src/generated/prisma/client';

/**
 * Seeds demo accounts (Admin + User) and sample upcoming events idempotently
 * so local development, manual testing, and screenshots work out of the box.
 */
async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const adminPasswordHash = await bcrypt.hash('adminpass123', 10);
    const userPasswordHash = await bcrypt.hash('password123', 10);

    await prisma.user.upsert({
      where: { email: 'admin@example.com' },
      update: {
        name: 'Admin User',
        passwordHash: adminPasswordHash,
        role: Role.ADMIN,
      },
      create: {
        name: 'Admin User',
        email: 'admin@example.com',
        passwordHash: adminPasswordHash,
        role: Role.ADMIN,
      },
    });

    await prisma.user.upsert({
      where: { email: 'user@example.com' },
      update: {
        name: 'Demo User',
        passwordHash: userPasswordHash,
        role: Role.USER,
      },
      create: {
        name: 'Demo User',
        email: 'user@example.com',
        passwordHash: userPasswordHash,
        role: Role.USER,
      },
    });

    const daysFromNow = (days: number, hourUtc = 18) => {
      const date = new Date(Date.now() + days * 86_400_000);
      date.setUTCHours(hourUtc, 0, 0, 0);
      return date;
    };

    const sampleEvents = [
      {
        eventCode: 'CON-101',
        name: 'Midnight Synthwave Live',
        venue: 'Metro Music Arena',
        category: 'concert',
        eventDate: daysFromNow(7, 19),
        ticketPrice: 59.99,
        seatsAvailable: 120,
      },
      {
        eventCode: 'CONF-202',
        name: 'Full-Stack Architecture Summit',
        venue: 'Grand Convention Center',
        category: 'conference',
        eventDate: daysFromNow(14, 9),
        ticketPrice: 149.0,
        seatsAvailable: 85,
      },
      {
        eventCode: 'SPT-303',
        name: 'City Championship Finals',
        venue: 'National Stadium',
        category: 'sports',
        eventDate: daysFromNow(21, 17),
        ticketPrice: 75.5,
        seatsAvailable: 200,
      },
      {
        eventCode: 'THR-404',
        name: 'The Glass Orchestra',
        venue: 'Royal Playhouse',
        category: 'theatre',
        eventDate: daysFromNow(10, 18),
        ticketPrice: 45.0,
        seatsAvailable: 4,
      },
      {
        eventCode: 'CON-505',
        name: 'Acoustic Unplugged Evening',
        venue: 'Blue Note Lounge',
        category: 'concert',
        eventDate: daysFromNow(30, 20),
        ticketPrice: 39.5,
        seatsAvailable: 0,
      },
      {
        eventCode: 'CONF-606',
        name: 'Cloud & AI Builders Day',
        venue: 'Innovation Hub Hall B',
        category: 'conference',
        eventDate: daysFromNow(45, 10),
        ticketPrice: 99.0,
        seatsAvailable: 60,
      },
    ];

    for (const event of sampleEvents) {
      await prisma.event.upsert({
        where: { eventCode: event.eventCode },
        update: {
          name: event.name,
          venue: event.venue,
          category: event.category,
          eventDate: event.eventDate,
          ticketPrice: event.ticketPrice,
          seatsAvailable: event.seatsAvailable,
        },
        create: event,
      });
    }

    console.log(
      'Seed completed: admin@example.com, user@example.com, and 6 sample events.',
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

void main().catch((error: unknown) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
