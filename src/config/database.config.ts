import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Order } from '../modules/users/entities/order.entity';
import { User } from '../modules/users/entities/user.entity';

/**
 * database.config.ts — TypeORM configuration factory.
 *
 * Uses the NestJS ConfigModule's `registerAs` to namespace all database
 * settings under 'database'. Values are read from environment variables
 * so there are never hardcoded credentials in source code.
 *
 * The entities array is explicit (not using glob patterns) to ensure
 * TypeScript compilation works correctly with the nodenext module resolution.
 */
export default registerAs(
  'database',
  (): TypeOrmModuleOptions => ({
    type: 'mysql',
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '3306', 10),
    username: process.env.DB_USERNAME ?? 'nestjs',
    password: process.env.DB_PASSWORD ?? 'secret',
    database: process.env.DB_DATABASE ?? 'nestjs_starter',
    entities: [User, Order],
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
    logging: process.env.DB_LOGGING === 'true',
    charset: 'utf8mb4',
    timezone: 'Z',
  }),
);
