import { ConflictException, Injectable, Logger } from '@nestjs/common';
import type { MemberView, SignUpRequest } from '@vb/shared-types';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MEMBER_RECORD_SELECT, toMemberView } from './auth.mapper';
import { hashPassword } from './password-policy';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly prisma: PrismaService) {}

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
      return toMemberView(user);
    } catch (error: unknown) {
      // Two sign-ups with the same email at once: the unique index decides, the loser gets the same 409.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('auth.emailTaken');
      }
      throw error;
    }
  }
}
