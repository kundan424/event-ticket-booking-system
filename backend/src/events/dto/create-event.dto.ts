import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  Min,
} from 'class-validator';

/**
 * Validates incoming fields when an Admin creates a new event.
 */
export class CreateEventDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Event code is required' })
  eventCode: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Event name is required' })
  name: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Venue is required' })
  venue: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Category is required' })
  category: string;

  @IsDateString({}, { message: 'eventDate must be a valid ISO date string' })
  eventDate: string;

  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'ticketPrice must be a valid number with up to 2 decimal places' },
  )
  @Min(0, { message: 'ticketPrice cannot be negative' })
  ticketPrice: number;

  @IsInt({ message: 'seatsAvailable must be a whole number' })
  @Min(0, { message: 'seatsAvailable cannot be negative' })
  seatsAvailable: number;
}
