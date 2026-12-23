import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { EmailVerificationService } from '../auth/email-verification.service';
import { NewDeviceAlertService } from '../auth/new-device-alert.service';
import { EMAIL_QUEUE, SEND_AUTH_EMAIL_JOB, type SendAuthEmailJob } from './queues';

/** Runs email jobs by calling feature services. No business rules here. */
@Processor(EMAIL_QUEUE)
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(
    private readonly emailVerification: EmailVerificationService,
    private readonly newDeviceAlert: NewDeviceAlertService,
  ) {
    super();
  }

  async process(job: Job<SendAuthEmailJob>): Promise<void> {
    if (job.name !== SEND_AUTH_EMAIL_JOB) {
      throw new Error(`[EmailProcessor.process] unknown job ${job.name}`);
    }
    const data = job.data;
    switch (data.kind) {
      case 'verify_email':
        await this.emailVerification.sendVerificationEmail(data.userId);
        return;
      case 'new_device':
        await this.newDeviceAlert.send(data.userId, data.sessionId);
        return;
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<SendAuthEmailJob> | undefined, error: Error): void {
    if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
      this.logger.error(
        {
          message: '[EmailProcessor.onFailed] send-auth-email gave up',
          jobId: job.id,
          userId: job.data.userId,
          kind: job.data.kind,
        },
        error.stack,
      );
    }
  }
}
