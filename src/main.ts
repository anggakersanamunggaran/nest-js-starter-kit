import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DomainExceptionFilter } from './common/filters/domain-exception.filter';

/**
 * main.ts — Application bootstrap.
 *
 * Global setup applied here:
 *
 * 1. ValidationPipe (global) — Validates all incoming request bodies/queries
 *    using class-validator decorators defined on DTO classes. `whitelist: true`
 *    strips any properties not declared on the DTO, preventing mass assignment.
 *    `transform: true` enables class-transformer so @Type() decorators work
 *    (e.g., coercing query param strings to numbers).
 *
 * 2. DomainExceptionFilter (global) — Catches all DomainException subclasses
 *    thrown anywhere in the application and translates them to structured
 *    JSON HTTP responses. Controllers never need try/catch for domain errors.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  // Global validation — enforced at the HTTP boundary
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: false,
      },
    }),
  );

  // Global domain exception handler
  app.useGlobalFilters(new DomainExceptionFilter());

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  console.log(`Application is running on: http://localhost:${port}`);
}

bootstrap();
