import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock';
import type { SessionActor } from '../common/auth/session-actor';
import { PrismaService } from '../prisma/prisma.service';
import { SESSION_TTL_DAYS } from './session-cookies';
import { createRawToken, hashToken } from './tokens';

const HOUR_MS = 60 * 60 * 1000;
const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * HOUR_MS;
const USER_AGENT_MAX = 512;

/** Sliding sessions are extended at most once an hour, so most requests do not write. */
export function needsRefresh(lastSeenAt: Date, now: Date): boolean {
  return now.getTime() - lastSeenAt.getTime() >= HOUR_MS;
}

export interface CreatedSession {
  rawToken: string;
  sessionId: string;
  /** True when the member had sessions before, none of them from this device. */
  isNewDevice: boolean;
}

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async create(
    userId: string,
    context: { deviceId: string; ip: string | undefined; userAgent: string | undefined },
  ): Promise<CreatedSession> {
    const rawToken = createRawToken();
    const deviceIdHash = hashToken(context.deviceId);
    const now = this.clock.now();
    const owner = { subjectType: 'user', subjectId: userId } as const;

    return this.prisma.$transaction(async (tx) => {
      const earlier = await tx.session.count({ where: owner });
      const sameDevice = earlier > 0 ? await tx.session.count({ where: { ...owner, deviceIdHash } }) : 0;
      const session = await tx.session.create({
        data: {
          ...owner,
          tokenHash: hashToken(rawToken),
          deviceIdHash,
          ip: context.ip ?? null,
          userAgent: context.userAgent?.slice(0, USER_AGENT_MAX) ?? null,
          lastSeenAt: now,
          expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
          createdAt: now,
        },
        select: { id: true },
      });
      return { rawToken, sessionId: session.id, isNewDevice: earlier > 0 && sameDevice === 0 };
    });
  }

  /** The member behind a session token, or null. `refreshed` means the cookie should be set again. */
  async authenticate(rawToken: string): Promise<{ actor: SessionActor; refreshed: boolean } | null> {
    const now = this.clock.now();
    const session = await this.prisma.session.findFirst({
      where: { tokenHash: hashToken(rawToken), subjectType: 'user', revokedAt: null, expiresAt: { gt: now } },
      select: { id: true, subjectId: true, lastSeenAt: true },
    });
    if (!session) return null;

    const user = await this.prisma.user.findUnique({
      where: { id: session.subjectId },
      select: { emailVerifiedAt: true, disabledAt: true },
    });
    if (!user || user.disabledAt !== null) return null;

    const refreshed = needsRefresh(session.lastSeenAt, now);
    if (refreshed) {
      await this.prisma.session.update({
        where: { id: session.id },
        data: { lastSeenAt: now, expiresAt: new Date(now.getTime() + SESSION_TTL_MS) },
      });
    }
    return {
      actor: {
        userId: session.subjectId,
        sessionId: session.id,
        emailVerified: user.emailVerifiedAt !== null,
      },
      refreshed,
    };
  }

  async revoke(sessionId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: this.clock.now() },
    });
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { subjectType: 'user', subjectId: userId, revokedAt: null },
      data: { revokedAt: this.clock.now() },
    });
  }
}
