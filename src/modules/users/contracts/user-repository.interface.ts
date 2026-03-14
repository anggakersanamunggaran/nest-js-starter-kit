import { User } from '../entities/user.entity';
import { GetUsersData } from '../dto/get-users.data';
import { CreateUserData } from '../dto/create-user.data';

/**
 * IUserRepository — Repository contract (Dependency Inversion Principle).
 *
 * The UserService and Action classes depend on this interface, never on the
 * concrete UserRepository class. This means:
 *   1. The service layer is fully decoupled from the ORM/database.
 *   2. A mock implementation can be injected in tests without touching TypeORM.
 *   3. Swapping the database engine requires only a new concrete class.
 *
 * Bound in UsersModule via: { provide: USER_REPOSITORY, useClass: UserRepository }
 */
export interface IUserRepository {
  /**
   * Find all active users matching the given filter criteria.
   * Returns users with their orders_count aggregation pre-populated.
   */
  findAllActive(filters: GetUsersData): Promise<[User[], number]>;

  /**
   * Find a single active user by ID. Throws UserNotFoundException if absent.
   */
  findById(id: number): Promise<User>;

  /**
   * Find a user by email, including the password column (opt-in).
   * Returns null if no user found — used by AuthService for login validation.
   */
  findByEmailWithPassword(email: string): Promise<User | null>;

  /**
   * Persist a new user. Throws DuplicateEmailException on unique constraint
   * violation, translating the raw database error into a domain exception.
   */
  create(data: CreateUserData): Promise<User>;
}

/**
 * Injection token for IUserRepository.
 * A Symbol ensures there are no string-collision risks with other tokens.
 */
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
