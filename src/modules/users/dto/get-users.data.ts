import { GetUsersDto } from './get-users.dto';

/**
 * GetUsersData — Internal domain DTO for the paginated user list query.
 *
 * Converts the HTTP query DTO into a clean, typed object for the repository.
 * Defaults are applied here so neither the service nor the repository
 * needs to guard against undefined values.
 */
export class GetUsersData {
  constructor(
    public readonly search: string | undefined,
    public readonly page: number,
    public readonly perPage: number,
    public readonly sortBy: 'name' | 'email' | 'created_at',
    public readonly sortOrder: 'ASC' | 'DESC',
  ) {}

  static fromRequest(dto: GetUsersDto): GetUsersData {
    return new GetUsersData(
      dto.search,
      dto.page ?? 1,
      dto.perPage ?? 15,
      dto.sortBy ?? 'created_at',
      dto.sortOrder ?? 'DESC',
    );
  }

  get offset(): number {
    return (this.page - 1) * this.perPage;
  }
}
