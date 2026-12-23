import type { EmailTokenPurpose } from '@vb/shared-types';
import type { JobsOptions } from 'bullmq';

export const EMAIL_QUEUE = 'email';
export const SEND_AUTH_EMAIL_JOB = 'send-auth-email';

/** Job payloads carry IDs only: never emails, names, tokens or links. */
export interface SendAuthEmailJob {
  userId: string;
  purpose: EmailTokenPurpose;
}

export const EMAIL_JOB_OPTIONS: JobsOptions = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 30_000 },
  removeOnComplete: true,
  removeOnFail: true,
};
