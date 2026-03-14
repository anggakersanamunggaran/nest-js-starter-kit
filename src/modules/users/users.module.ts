import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreateUserAction } from './actions/create-user.action';
import { USER_REPOSITORY } from './contracts/user-repository.interface';
import { Order } from './entities/order.entity';
import { User } from './entities/user.entity';
import { AdminNewUserProcessor, ADMIN_NEW_USER_QUEUE } from './jobs/admin-new-user.job';
import { WelcomeUserProcessor, WELCOME_USER_QUEUE } from './jobs/welcome-user.job';
import { UserPolicy } from './policies/user.policy';
import { UserRepository } from './repositories/user.repository';
import { UserService } from './services/user.service';
import { UsersController } from './users.controller';

/**
 * UsersModule — Bounded context for all user-related features.
 *
 * Key wiring decisions:
 *
 * 1. Repository Interface Binding:
 *    `{ provide: USER_REPOSITORY, useClass: UserRepository }`
 *    The service and action classes declare `@Inject(USER_REPOSITORY)` —
 *    they never import UserRepository directly. This is Dependency Inversion
 *    in practice: the module owns the binding, the consumers own only the
 *    interface contract.
 *
 * 2. Bull Queue Registration:
 *    Each queue is registered with BullModule.registerQueue so that the
 *    @InjectQueue decorator in actions resolves the correct queue instance.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([User, Order]),
    BullModule.registerQueue(
      { name: WELCOME_USER_QUEUE },
      { name: ADMIN_NEW_USER_QUEUE },
    ),
  ],
  controllers: [UsersController],
  providers: [
    // Repository binding — Dependency Inversion
    { provide: USER_REPOSITORY, useClass: UserRepository },

    // Read service
    UserService,

    // Write actions
    CreateUserAction,

    // Policy
    UserPolicy,

    // Queue processors
    WelcomeUserProcessor,
    AdminNewUserProcessor,
  ],
})
export class UsersModule {}
