import { DomainException } from './domain.exception';

/**
 * UserNotFoundException
 *
 * Thrown by UserRepository when a lookup by ID returns no result.
 * Returns HTTP 404 via the DomainExceptionFilter.
 */
export class UserNotFoundException extends DomainException {
  constructor(id: number) {
    super(`User with ID ${id} was not found.`, 'USER_NOT_FOUND', 404);
  }
}
