import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

/**
 * Helper to ignore empty query strings (e.g. ?name=) while trimming real values.
 */
const emptyToUndefined = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') {
    return value;
  }
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

/**
 * Helper to parse optional numeric query params cleanly without turning "" into 0.
 */
const toOptionalNumber = ({ value }: { value: unknown }) => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  return Number(value);
};

/**
 * Validates optional query parameters for GET /api/events/search.
 */
export class SearchEventsDto {
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  name?: string;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  venue?: string;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  category?: string;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsDateString({}, { message: 'startDate must be a valid ISO date string' })
  startDate?: string;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsDateString({}, { message: 'endDate must be a valid ISO date string' })
  endDate?: string;

  @Transform(toOptionalNumber)
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'minPrice must be a valid number' },
  )
  @Min(0, { message: 'minPrice cannot be negative' })
  minPrice?: number;

  @Transform(toOptionalNumber)
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'maxPrice must be a valid number' },
  )
  @Min(0, { message: 'maxPrice cannot be negative' })
  maxPrice?: number;
}
