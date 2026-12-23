import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { EmailTokenPurpose } from '@vb/shared-types';
import type { Job } from 'bullmq';
import { EmailVerificationService } from '../auth/email-verification.service';
import { EMAIL_QUEUE, SEND_AUTH_EMAIL_JOB, type SendAuthEmailJob } from './queues';

/** Runs email jobs by calling feature services. No business rules here. */
@Processor(EMAIL_QUEUE)
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(private readonly emailVerification: EmailVerificationService) {
    super();
  }

  async process(job: Job<SendAuthEmailJob>): Promise<void> {
    if (job.name !== SEND_AUTH_EMAIL_JOB) {
      throw new Error(`[EmailProcessor.process] unknown job ${job.name}`);
    }
    await this.handlers[job.data.purpose](job.data.userId);
  }

  /** One sender per purpose. The Record type makes a missing purpose a compile error. */
  private readonly handlers: Record<EmailTokenPurpose, (userId: string) => Promise<void>> = {
    verify_email: (userId) => this.emailVerification.sendVerificationEmail(userId),
  };

  @OnWorkerEvent('failed')
  onFailed(job: Job<SendAuthEmailJob> | undefined, error: Error): void {
    if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
      this.logger.error(
        {
          message: '[EmailProcessor.onFailed] send-auth-email gave up',
          jobId: job.id,
          userId: job.data.userId,
          purpose: job.data.purpose,
        },
        error.stack,
      );
    }
  }
}
