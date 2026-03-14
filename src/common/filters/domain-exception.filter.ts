import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { DomainException } from '../../modules/users/exceptions/domain.exception';

/**
 * DomainExceptionFilter — Global exception filter for domain errors.
 *
 * Architecture role: this filter is the single, centralized point where domain
 * exceptions are translated into HTTP responses. Controllers never catch
 * exceptions themselves — they remain thin by delegating all error handling here.
 *
 * Flow:
 *   Repository throws DomainException subclass
 *     → propagates through Action → Controller (unhandled)
 *     → caught here
 *     → serialized to a consistent JSON envelope
 */
@Catch(DomainException)
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: DomainException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = exception.statusCode ?? HttpStatus.INTERNAL_SERVER_ERROR;

    this.logger.warn(
      `DomainException [${exception.errorCode}] on ${request.method} ${request.url}: ${exception.message}`,
    );

    response.status(status).json({
      statusCode: status,
      error_code: exception.errorCode,
      message: exception.message,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
