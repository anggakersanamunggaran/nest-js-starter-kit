import { DomainException } from './domain.exception';

/**
 * DuplicateEmailException
 *
 * Thrown by UserRepository when a TypeORM UniqueConstraintError is detected
 * on the `email` column. The repository translates the raw DB error into this
 * domain-meaningful exception so that the service/action layers never have to
 * reason about database error codes.
 *
 * The DomainExceptionFilter catches this and returns HTTP 409.
 */
export class DuplicateEmailException extends DomainException {
  constructor(email: string) {
    super(
      `A user with email "${email}" already exists.`,
      'DUPLICATE_EMAIL',
      409,
    );
  }
}
