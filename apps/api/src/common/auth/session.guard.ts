import { type CanActivate, type ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { readSessionToken, setSessionCookie } from '../../auth/session-cookies';
import { SessionService } from '../../auth/session.service';
import { IS_PUBLIC } from './decorators';

/** Global: every route needs a valid session unless marked @Public(). */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()])) {
      return true;
    }
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const rawToken = readSessionToken(request);
    const result = rawToken === undefined ? null : await this.sessions.authenticate(rawToken);
    if (!rawToken || !result) {
      throw new UnauthorizedException('auth.unauthenticated');
    }
    if (result.refreshed) {
      setSessionCookie(http.getResponse<Response>(), rawToken);
    }
    request.vbActor = result.actor;
    return true;
  }
}
