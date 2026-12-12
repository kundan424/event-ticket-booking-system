import { Injectable } from '@nestjs/common';
import { Role, User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type UserRecord = User;

/**
 * Data access layer for user accounts (equivalent to a Spring Data Repository).
 */
@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Finds a user by their unique normalized email address.
   */
  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  /**
   * Finds a user by their unique ID.
   */
  async findById(id: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  /**
   * Inserts a new user record into PostgreSQL.
   */
  async create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role?: Role;
  }): Promise<UserRecord> {
    return this.prisma.user.create({ data });
  }
}
