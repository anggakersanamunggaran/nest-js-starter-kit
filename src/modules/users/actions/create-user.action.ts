import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import type { IUserRepository } from '../contracts/user-repository.interface';
import { USER_REPOSITORY } from '../contracts/user-repository.interface';
import { CreateUserData } from '../dto/create-user.data';
import { User } from '../entities/user.entity';
import { WELCOME_USER_QUEUE, WelcomeUserJobPayload } from '../jobs/welcome-user.job';
import { ADMIN_NEW_USER_QUEUE, AdminNewUserJobPayload } from '../jobs/admin-new-user.job';

/**
 * CreateUserAction — CQRS-lite write operation for user creation.
 *
 * Architecture principle: ALL mutations go through Action classes.
 * The UserService is read-only. This separation means:
 *   1. Each action has a single responsibility (SRP).
 *   2. Actions are independently testable.
 *   3. Write logic never pollutes the read/query path.
 *
 * Responsibilities of this action:
 *   1. Delegate persistence to the repository.
 *   2. Enqueue async welcome and admin notification emails.
 *   3. Return the created User entity.
 *
 * This action does NOT validate input — that already happened at the
 * controller boundary via the ValidationPipe and CreateUserDto.
 */
@Injectable()
export class CreateUserAction {
  private readonly logger = new Logger(CreateUserAction.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,

    @InjectQueue(WELCOME_USER_QUEUE)
    private readonly welcomeQueue: Queue<WelcomeUserJobPayload>,

    @InjectQueue(ADMIN_NEW_USER_QUEUE)
    private readonly adminQueue: Queue<AdminNewUserJobPayload>,
  ) {}

  async execute(data: CreateUserData): Promise<User> {
    const user = await this.userRepository.create(data);

    await this.dispatchEmails(user);

    return user;
  }

  private async dispatchEmails(user: User): Promise<void> {
    try {
      await Promise.all([
        this.welcomeQueue.add({
          userId: user.id,
          name: user.name,
          email: user.email,
        }),
        this.adminQueue.add({
          userId: user.id,
          name: user.name,
          email: user.email,
        }),
      ]);

      this.logger.log(`Queued welcome and admin emails for user ${user.id}`);
    } catch (error) {
      // Email dispatch failure should NOT fail the user creation.
      // Log the error and continue — the user was created successfully.
      this.logger.error(
        `Failed to enqueue emails for user ${user.id}`,
        error,
      );
    }
  }
}
