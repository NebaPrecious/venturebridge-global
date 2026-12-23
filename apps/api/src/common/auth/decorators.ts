import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { SessionActor } from './session-actor';

export const IS_PUBLIC = 'vb:isPublic';
export const ALLOW_UNVERIFIED_EMAIL = 'vb:allowUnverifiedEmail';

/** No session needed. Every other route requires one (SessionGuard is global). */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC, true);

/** A signed-in member may use this route before confirming their email. Keep this list short. */
export const AllowUnverifiedEmail = (): MethodDecorator & ClassDecorator =>
  SetMetadata(ALLOW_UNVERIFIED_EMAIL, true);

/** The signed-in member. Only on routes behind SessionGuard. */
export const CurrentActor = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SessionActor => {
    const actor = context.switchToHttp().getRequest<Request>().vbActor;
    if (!actor) {
      throw new UnauthorizedException('auth.unauthenticated');
    }
    return actor;
  },
);
