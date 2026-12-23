import type { JobsOptions } from 'bullmq';

export const EMAIL_QUEUE = 'email';
export const SEND_AUTH_EMAIL_JOB = 'send-auth-email';

/** Job payloads carry IDs only: never emails, names, tokens or links. */
export type SendAuthEmailJob =
  { kind: 'verify_email'; userId: string } | { kind: 'new_device'; userId: string; sessionId: string };

export type AuthEmailKind = SendAuthEmailJob['kind'];

export const EMAIL_JOB_OPTIONS: JobsOptions = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 30_000 },
  removeOnComplete: true,
  removeOnFail: true,
};
