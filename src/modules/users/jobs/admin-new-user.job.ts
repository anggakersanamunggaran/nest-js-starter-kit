import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job } from 'bull';

export const ADMIN_NEW_USER_QUEUE = 'admin-new-user';

export interface AdminNewUserJobPayload {
  userId: number;
  name: string;
  email: string;
}

/**
 * AdminNewUserProcessor — Bull queue processor for notifying admins of new users.
 *
 * Runs asynchronously after user creation, notifying administrators that a new
 * user has registered. Decoupled from the HTTP response via the Bull queue.
 */
@Processor(ADMIN_NEW_USER_QUEUE)
export class AdminNewUserProcessor {
  private readonly logger = new Logger(AdminNewUserProcessor.name);

  @Process()
  async handleAdminNotification(job: Job<AdminNewUserJobPayload>): Promise<void> {
    const { userId, name, email } = job.data;

    this.logger.log(
      `[AdminNewUserMail] Notifying admins of new user: ${name} <${email}> (userId: ${userId})`,
    );

    // TODO: inject MailService and send actual admin notification here.
    // Example:
    //   await this.mailService.sendAdminNewUserEmail({ name, email });
  }
}
