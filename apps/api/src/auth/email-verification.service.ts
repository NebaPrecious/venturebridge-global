import { InjectQueue } from '@nestjs/bullmq';
import {
  ConflictException,
  GoneException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { MemberView } from '@vb/shared-types';
import type { Queue } from 'bullmq';
import { Clock } from '../common/clock';
import { AppConfig } from '../config/app-config';
import { Prisma } from '../generated/prisma/client';
import { EMAIL_QUEUE, SEND_AUTH_EMAIL_JOB, type SendAuthEmailJob } from '../jobs/queues';
import { EMAIL_PROVIDER, type EmailProvider } from '../notifications/email/email-provider';
import { renderVerifyEmail } from '../notifications/email/templates/verify-email.template';
import { PrismaService } from '../prisma/prisma.service';
import { MEMBER_RECORD_SELECT, toMemberView } from './auth.mapper';
import { VERIFY_EMAIL_RESEND_COOLDOWN_SECONDS, VERIFY_EMAIL_TOKEN_TTL_HOURS } from './email-tokens';
import { createRawToken, hashToken } from './tokens';

const HOUR_MS = 60 * 60 * 1000;

@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger(EmailVerificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly config: AppConfig,
    @InjectQueue(EMAIL_QUEUE) private readonly emailQueue: Queue<SendAuthEmailJob>,
    @Inject(EMAIL_PROVIDER) private readonly emailProvider: EmailProvider,
  ) {}

  /** Queues the new-device alert for a session just created. */
  async queueNewDeviceAlert(userId: string, sessionId: string): Promise<void> {
    await this.emailQueue.add(
      SEND_AUTH_EMAIL_JOB,
      { kind: 'new_device', userId, sessionId },
      { jobId: `new_device-${sessionId}` },
    );
  }

  /** Queues the confirmation email. While one is still waiting for this user, a second is ignored. */
  async queueVerificationEmail(userId: string): Promise<void> {
    await this.emailQueue.add(
      SEND_AUTH_EMAIL_JOB,
      { kind: 'verify_email', userId },
      // BullMQ refuses ':' in custom job IDs.
      { jobId: `verify_email-${userId}` },
    );
  }

  /**
   * Sends a new link if the account exists, is unconfirmed, and had no link in the last 60 s.
   * Otherwise does nothing. The caller always answers 204, so nobody can learn who has an account.
   */
  async resend(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, emailVerifiedAt: true },
    });
    if (!user || user.emailVerifiedAt !== null) return;

    const latest = await this.prisma.emailToken.findFirst({
      where: { userId: user.id, purpose: 'verify_email' },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    const cooldownMs = VERIFY_EMAIL_RESEND_COOLDOWN_SECONDS * 1000;
    if (latest && this.clock.now().getTime() - latest.createdAt.getTime() < cooldownMs) return;

    await this.queueVerificationEmail(user.id);
  }

  /**
   * Called by the email job. Creates the token (only its hash is stored), makes older links unusable,
   * and sends the email. A send failure throws so the job is retried.
   */
  async sendVerificationEmail(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, fullName: true, locale: true, emailVerifiedAt: true },
    });
    if (!user || user.emailVerifiedAt !== null) {
      this.logger.debug({ message: '[EmailVerificationService.sendVerificationEmail] skipped', userId });
      return;
    }

    const rawToken = createRawToken();
    const now = this.clock.now();
    try {
      await this.prisma.$transaction([
        this.prisma.emailToken.updateMany({
          where: { userId, purpose: 'verify_email', usedAt: null },
          data: { usedAt: now },
        }),
        this.prisma.emailToken.create({
          data: {
            userId,
            purpose: 'verify_email',
            tokenHash: hashToken(rawToken),
            expiresAt: new Date(now.getTime() + VERIFY_EMAIL_TOKEN_TTL_HOURS * HOUR_MS),
            createdAt: now,
          },
        }),
      ]);
    } catch (error: unknown) {
      // The user was removed in between: nothing to send, and retrying will not help.
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2003', 'P2025'].includes(error.code)) {
        this.logger.debug({ message: '[EmailVerificationService.sendVerificationEmail] user gone', userId });
        return;
      }
      throw error;
    }

    const link = new URL('/verify-email', this.config.webAppOrigin);
    link.searchParams.set('token', rawToken);
    const email = renderVerifyEmail({
      locale: user.locale,
      fullName: user.fullName,
      link: link.toString(),
      validHours: VERIFY_EMAIL_TOKEN_TTL_HOURS,
    });
    await this.emailProvider.send({ to: user.email, ...email });
    this.logger.log({ message: '[EmailVerificationService.sendVerificationEmail] sent', userId });
  }

  /** Confirms the email address of the token's owner. Unknown 404, used 409, expired 410. */
  async verify(rawToken: string): Promise<MemberView> {
    const token = await this.prisma.emailToken.findFirst({
      where: { tokenHash: hashToken(rawToken), purpose: 'verify_email' },
      select: { id: true, userId: true, usedAt: true, expiresAt: true },
    });
    if (!token) {
      throw new NotFoundException('auth.tokenInvalid');
    }
    if (token.usedAt !== null) {
      throw new ConflictException('auth.tokenUsed');
    }
    const now = this.clock.now();
    if (token.expiresAt.getTime() <= now.getTime()) {
      throw new GoneException('auth.tokenExpired');
    }

    return this.prisma.$transaction(async (tx) => {
      const claimed = await tx.emailToken.updateMany({
        where: { id: token.id, usedAt: null },
        data: { usedAt: now },
      });
      if (claimed.count === 0) {
        // Another request used it first.
        throw new ConflictException('auth.tokenUsed');
      }
      await tx.user.updateMany({
        where: { id: token.userId, emailVerifiedAt: null },
        data: { emailVerifiedAt: now },
      });
      const user = await tx.user.findUniqueOrThrow({
        where: { id: token.userId },
        select: MEMBER_RECORD_SELECT,
      });
      this.logger.log({ message: '[EmailVerificationService.verify] email confirmed', userId: token.userId });
      return toMemberView(user);
    });
  }
}
