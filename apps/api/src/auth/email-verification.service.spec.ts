import type { Queue } from 'bullmq';
import type { Clock } from '../common/clock';
import type { AppConfig } from '../config/app-config';
import type { SendAuthEmailJob } from '../jobs/queues';
import type { EmailProvider } from '../notifications/email/email-provider';
import type { PrismaService } from '../prisma/prisma.service';
import { EmailVerificationService } from './email-verification.service';

const NOW = new Date('2026-12-23T12:00:00Z');
const USER_ID = '00000000-0000-4000-8000-000000000001';

function setup(options: {
  user?: { id: string; emailVerifiedAt: Date | null } | null;
  latestTokenAt?: Date;
}) {
  const added: { name: string; data: SendAuthEmailJob }[] = [];
  const queue = {
    add: (name: string, data: SendAuthEmailJob) => {
      added.push({ name, data });
      return Promise.resolve();
    },
  };
  const prisma = {
    user: { findUnique: () => Promise.resolve(options.user ?? null) },
    emailToken: {
      findFirst: () => Promise.resolve(options.latestTokenAt ? { createdAt: options.latestTokenAt } : null),
    },
  };
  const clock: Clock = { now: () => NOW };
  const service = new EmailVerificationService(
    prisma as unknown as PrismaService,
    clock,
    {} as AppConfig,
    queue as unknown as Queue<SendAuthEmailJob>,
    {} as EmailProvider,
  );
  return { service, added };
}

describe('EmailVerificationService', () => {
  it('queues a job whose payload holds only the user ID and purpose', async () => {
    const { service, added } = setup({});
    await service.queueVerificationEmail(USER_ID);
    expect(added).toHaveLength(1);
    expect(added[0]?.name).toBe('send-auth-email');
    expect(Object.keys(added[0]?.data ?? {}).sort()).toEqual(['kind', 'userId']);
  });

  it('queues the new-device alert with IDs only', async () => {
    const { service, added } = setup({});
    await service.queueNewDeviceAlert(USER_ID, 'session-1');
    expect(added[0]?.data).toEqual({ kind: 'new_device', userId: USER_ID, sessionId: 'session-1' });
  });

  it('does nothing for an unknown email or a confirmed member', async () => {
    for (const user of [null, { id: USER_ID, emailVerifiedAt: NOW }]) {
      const { service, added } = setup({ user });
      await service.resend('member@example.com');
      expect(added).toHaveLength(0);
    }
  });

  it('waits 60 seconds between emails', async () => {
    const unconfirmed = { id: USER_ID, emailVerifiedAt: null };

    const tooSoon = setup({ user: unconfirmed, latestTokenAt: new Date(NOW.getTime() - 59_000) });
    await tooSoon.service.resend('member@example.com');
    expect(tooSoon.added).toHaveLength(0);

    const later = setup({ user: unconfirmed, latestTokenAt: new Date(NOW.getTime() - 60_000) });
    await later.service.resend('member@example.com');
    expect(later.added).toHaveLength(1);

    const never = setup({ user: unconfirmed });
    await never.service.resend('member@example.com');
    expect(never.added).toHaveLength(1);
  });
});
