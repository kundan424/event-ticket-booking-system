import { Module } from '@nestjs/common';
import { UsersRepository } from './users.repository';

/**
 * Encapsulates user persistence so other feature modules (e.g. AuthModule)
 * can inject UsersRepository without touching Prisma directly.
 */
@Module({
  providers: [UsersRepository],
  exports: [UsersRepository],
})
export class UsersModule {}
