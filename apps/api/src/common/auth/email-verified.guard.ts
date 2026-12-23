import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ALLOW_UNVERIFIED_EMAIL, IS_PUBLIC } from './decorators';

/** Global: signed-in routes need a confirmed email unless marked @AllowUnverifiedEmail(). */
@Injectable()
export class EmailVerifiedGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets) ||
      this.reflector.getAllAndOverride<boolean>(ALLOW_UNVERIFIED_EMAIL, targets)
    ) {
      return true;
    }
    if (context.switchToHttp().getRequest<Request>().vbActor?.emailVerified !== true) {
      throw new ForbiddenException('auth.emailNotVerified');
    }
    return true;
  }
}
