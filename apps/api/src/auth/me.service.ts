import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { MeView } from '@vb/shared-types';
import type { SessionActor } from '../common/auth/session-actor';
import { PrismaService } from '../prisma/prisma.service';
import { MEMBER_RECORD_SELECT, toMeView } from './auth.mapper';

@Injectable()
export class MeService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(actor: SessionActor): Promise<MeView> {
    const user = await this.prisma.user.findUnique({
      where: { id: actor.userId },
      select: MEMBER_RECORD_SELECT,
    });
    if (!user) {
      throw new UnauthorizedException('auth.unauthenticated');
    }
    return toMeView(user);
  }
}
