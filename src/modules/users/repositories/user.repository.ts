import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { IUserRepository } from '../contracts/user-repository.interface';
import { CreateUserData } from '../dto/create-user.data';
import { GetUsersData } from '../dto/get-users.data';
import { DuplicateEmailException } from '../exceptions/duplicate-email.exception';
import { UserNotFoundException } from '../exceptions/user-not-found.exception';
import * as bcrypt from 'bcrypt';

// MySQL duplicate entry error number
const MYSQL_DUPLICATE_ENTRY_CODE = 'ER_DUP_ENTRY';

/**
 * UserRepository — Concrete implementation of IUserRepository.
 *
 * Architecture responsibilities:
 *   1. ALL database queries for the users domain live here. Never in services.
 *   2. Translates low-level TypeORM / DB errors into domain exceptions.
 *   3. Owns the hashing of passwords — it is the only layer that knows
 *      the password is stored hashed; callers pass the plain-text value.
 *
 * This class is registered against the IUserRepository token in UsersModule,
 * so the service layer never imports this file directly.
 */
@Injectable()
export class UserRepository implements IUserRepository {
  private readonly logger = new Logger(UserRepository.name);
  private readonly SALT_ROUNDS = 12;

  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  async findAllActive(filters: GetUsersData): Promise<[User[], number]> {
    const qb = this.repository
      .createQueryBuilder('user')
      .leftJoin('user.orders', 'order')
      .addSelect('COUNT(order.id)', 'user_ordersCount')
      .where('user.active = :active', { active: true })
      .groupBy('user.id')
      .orderBy(
        `user.${this.mapSortColumn(filters.sortBy)}`,
        filters.sortOrder,
      )
      .skip(filters.offset)
      .take(filters.perPage);

    if (filters.search) {
      qb.andWhere(
        '(user.name LIKE :search OR user.email LIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    const [users, count] = await qb.getManyAndCount();
    return [users, count];
  }

  async findById(id: number): Promise<User> {
    const user = await this.repository.findOne({ where: { id, active: true } });

    if (!user) {
      throw new UserNotFoundException(id);
    }

    return user;
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.repository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();
  }

  async create(data: CreateUserData): Promise<User> {
    try {
      const hashedPassword = await bcrypt.hash(data.password, this.SALT_ROUNDS);

      const user = this.repository.create({
        name: data.name,
        email: data.email,
        password: hashedPassword,
        role: data.role,
      });

      return await this.repository.save(user);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as any).code === MYSQL_DUPLICATE_ENTRY_CODE
      ) {
        throw new DuplicateEmailException(data.email);
      }

      this.logger.error('Unexpected error creating user', error);
      throw error;
    }
  }

  /**
   * Map the sortBy field name to the actual entity column name.
   * TypeORM uses camelCase column names internally.
   */
  private mapSortColumn(sortBy: string): string {
    const map: Record<string, string> = {
      name: 'name',
      email: 'email',
      created_at: 'createdAt',
    };
    return map[sortBy] ?? 'createdAt';
  }
}
