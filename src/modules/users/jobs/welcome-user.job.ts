import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job } from 'bull';

export const WELCOME_USER_QUEUE = 'welcome-user';

export interface WelcomeUserJobPayload {
  userId: number;
  name: string;
  email: string;
}

/**
 * WelcomeUserProcessor — Bull queue processor for sending the welcome email.
 *
 * Architecture note: email dispatch is intentionally async and decoupled from
 * the HTTP request lifecycle. The CreateUserAction enqueues the job; this
 * processor runs it in the background. The HTTP response returns to the client
 * before this processor ever executes.
 *
 * In production, replace the logger.log call with your mailer integration
 * (e.g., Nodemailer, SendGrid, AWS SES via a dedicated MailService).
 */
@Processor(WELCOME_USER_QUEUE)
export class WelcomeUserProcessor {
  private readonly logger = new Logger(WelcomeUserProcessor.name);

  @Process()
  async handleWelcomeUser(job: Job<WelcomeUserJobPayload>): Promise<void> {
    const { userId, name, email } = job.data;

    this.logger.log(
      `[WelcomeUserMail] Sending welcome email to ${name} <${email}> (userId: ${userId})`,
    );

    // TODO: inject MailService and send actual email here.
    // Example:
    //   await this.mailService.sendWelcomeEmail({ name, email });
  }
}
