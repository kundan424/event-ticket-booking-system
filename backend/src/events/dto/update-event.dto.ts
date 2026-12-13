import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

/**
 * Validates optional fields when an Admin updates an existing event.
 */
export class UpdateEventDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Event code cannot be empty' })
  eventCode?: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Event name cannot be empty' })
  name?: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Venue cannot be empty' })
  venue?: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Category cannot be empty' })
  category?: string;

  @IsOptional()
  @IsDateString({}, { message: 'eventDate must be a valid ISO date string' })
  eventDate?: string;

  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'ticketPrice must be a valid number with up to 2 decimal places' },
  )
  @Min(0, { message: 'ticketPrice cannot be negative' })
  ticketPrice?: number;

  @IsOptional()
  @IsInt({ message: 'seatsAvailable must be a whole number' })
  @Min(0, { message: 'seatsAvailable cannot be negative' })
  seatsAvailable?: number;
}
