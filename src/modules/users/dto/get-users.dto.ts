import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';

/**
 * GetUsersDto — Request boundary validator for the GET /api/users endpoint.
 *
 * Handles query parameter parsing and validation. Numbers are coerced via
 * @Type(() => Number) since query params arrive as strings from the HTTP layer.
 */
export class GetUsersDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @IsIn(['name', 'email', 'created_at'], {
    message: 'sortBy must be one of: name, email, created_at',
  })
  sortBy?: 'name' | 'email' | 'created_at' = 'created_at';

  @IsOptional()
  @IsIn(['ASC', 'DESC', 'asc', 'desc'])
  @Transform(({ value }) => (value as string)?.toUpperCase())
  sortOrder?: 'ASC' | 'DESC' = 'DESC';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  perPage?: number = 15;
}
