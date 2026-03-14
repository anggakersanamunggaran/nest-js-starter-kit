import { Inject, Injectable } from '@nestjs/common';
import type { IUserRepository } from '../contracts/user-repository.interface';
import { USER_REPOSITORY } from '../contracts/user-repository.interface';
import { GetUsersData } from '../dto/get-users.data';
import { User } from '../entities/user.entity';

/**
 * UserService — READ-ONLY query service.
 *
 * This service is intentionally read-only. It handles only data retrieval.
 * All write operations (mutations) go through dedicated Action classes.
 *
 * Why the separation?
 *   - Keeps the query path clean and focused.
 *   - Actions are independently testable and composable.
 *   - Prevents the classic "fat service" anti-pattern where one class
 *     accumulates every piece of business logic over time.
 *
 * The service depends on IUserRepository (the interface), not on the
 * concrete UserRepository class. This is Dependency Inversion in practice.
 */
@Injectable()
export class UserService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
  ) {}

  /**
   * Retrieve a paginated list of active users with optional search and sorting.
   * Returns the raw [users, total] tuple — transformation to the response
   * resource happens in the controller via UserResource.
   */
  async getActiveUsers(filters: GetUsersData): Promise<[User[], number]> {
    return this.userRepository.findAllActive(filters);
  }
}
