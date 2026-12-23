import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import type { MemberView, MeView, SignInRequest, SignUpRequest } from '@vb/shared-types';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MEMBER_RECORD_SELECT, toMemberView, toMeView } from './auth.mapper';
import { EmailVerificationService } from './email-verification.service';
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from './password-policy';
import { SessionService } from './session.service';
import { SignInAttemptsService } from './sign-in-attempts.service';

export interface SignInContext {
  ip: string;
  userAgent: string | undefined;
  deviceId: string;
}

const QUEUE_TIMEOUT_MS = 3000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailVerification: EmailVerificationService,
    private readonly sessions: SessionService,
    private readonly attempts: SignInAttemptsService,
  ) {}

  /** Creates a member with the profile for the chosen role. One email per person, whatever their roles. */
  async signUp(input: SignUpRequest): Promise<MemberView> {
    const existing = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('auth.emailTaken');
    }

    const passwordHash = await hashPassword(input.password);
    const profile = { create: {} };

    try {
      // One nested create: Prisma writes the user and the profile in one transaction.
      const user = await this.prisma.user.create({
        data: {
          email: input.email,
          passwordHash,
          fullName: input.fullName,
          phone: input.phone,
          locale: input.locale,
          ...(input.role === 'founder' ? { founderProfile: profile } : { investorProfile: profile }),
        },
        select: MEMBER_RECORD_SELECT,
      });
      this.logger.log({ message: '[AuthService.signUp] member created', userId: user.id, role: input.role });
      await this.queueSafely(() => this.emailVerification.queueVerificationEmail(user.id), {
        message: '[AuthService.signUp] could not queue verification email',
        userId: user.id,
      });
      return toMemberView(user);
    } catch (error: unknown) {
      // Two sign-ups with the same email at once: the unique index decides, the loser gets the same 409.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('auth.emailTaken');
      }
      throw error;
    }
  }

  /**
   * Checks the password and starts a session. Unknown email and wrong password give the same 401;
   * the 6th failure in 15 minutes for an account (or the 21st for an IP) gives 429, even with the right password.
   */
  async signIn(input: SignInRequest, context: SignInContext): Promise<{ rawToken: string; me: MeView }> {
    await this.attempts.assertAllowed(input.email, context.ip);

    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { ...MEMBER_RECORD_SELECT, passwordHash: true, disabledAt: true },
    });
    const passwordOk = await verifyPassword(
      user?.passwordHash ?? (await DUMMY_PASSWORD_HASH),
      input.password,
    );
    if (!user || !passwordOk) {
      await this.attempts.recordFailure(input.email, context.ip);
      throw new UnauthorizedException('auth.invalidCredentials');
    }
    if (user.disabledAt !== null) {
      throw new ForbiddenException('auth.accountDisabled');
    }
    await this.attempts.clearAccount(input.email);

    const session = await this.sessions.create(user.id, context);
    this.logger.log({
      message: '[AuthService.signIn] signed in',
      userId: user.id,
      sessionId: session.sessionId,
    });
    if (session.isNewDevice) {
      await this.queueSafely(() => this.emailVerification.queueNewDeviceAlert(user.id, session.sessionId), {
        message: '[AuthService.signIn] could not queue new-device alert',
        userId: user.id,
      });
    }
    return { rawToken: session.rawToken, me: toMeView(user) };
  }

  /**
   * The request succeeds even if an email cannot be queued. BullMQ waits for Redis to come back
   * instead of failing, so this gives up waiting after 3 s and logs (IDs only).
   */
  private async queueSafely(
    task: () => Promise<void>,
    log: { message: string; userId: string },
  ): Promise<void> {
    try {
      await Promise.race([
        task(),
        new Promise<never>((_resolve, reject) => {
          setTimeout(() => {
            reject(new Error('queueing timed out'));
          }, QUEUE_TIMEOUT_MS).unref();
        }),
      ]);
    } catch (error: unknown) {
      this.logger.error(log, error instanceof Error ? error.stack : undefined);
    }
  }
}
