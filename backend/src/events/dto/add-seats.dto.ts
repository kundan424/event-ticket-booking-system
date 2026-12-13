import { IsInt, Min } from 'class-validator';

/**
 * Validates the seat count added by an Admin via POST /api/events/:id/add-seats.
 */
export class AddSeatsDto {
  @IsInt({ message: 'seats must be a whole number' })
  @Min(1, { message: 'seats must be at least 1' })
  seats: number;
}
