import { IsInt, Min } from 'class-validator';

/**
 * Validates the ticket quantity sent to POST /api/events/:id/book.
 */
export class BookTicketsDto {
  @IsInt({ message: 'tickets must be a whole number' })
  @Min(1, { message: 'tickets must be at least 1' })
  tickets: number;
}
