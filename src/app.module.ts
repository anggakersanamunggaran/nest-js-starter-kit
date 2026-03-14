import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import databaseConfig from './config/database.config';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';

/**
 * AppModule — Application root module.
 *
 * Responsibilities:
 *   1. Bootstrap global configuration (ConfigModule).
 *   2. Initialize database connection (TypeOrmModule).
 *   3. Initialize Bull queue connection (BullModule).
 *   4. Import feature modules.
 *
 * The default AppController and AppService from the scaffold are intentionally
 * removed — this is a feature-modular application with no top-level routes.
 */
@Module({
  imports: [
    // Global config — makes ConfigService available everywhere
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig],
      envFilePath: '.env',
    }),

    // Database — async to allow ConfigService injection
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...config.get('database'),
      }),
    }),

    // Bull queue — async Redis connection via env vars
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        redis: {
          host: config.get<string>('REDIS_HOST', 'localhost'),
          port: config.get<number>('REDIS_PORT', 6379),
        },
      }),
    }),

    // Feature modules
    UsersModule,
    AuthModule,
  ],
})
export class AppModule {}
