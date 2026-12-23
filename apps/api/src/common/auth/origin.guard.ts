import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { AppConfig } from '../../config/app-config';

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * A write is refused only when it carries an Origin that is not ours. Browsers always send Origin on
 * these requests; curl and the later app-store build send none and are allowed (decided 2026-12-23).
 */
export function isAllowedOrigin(
  method: string,
  origin: string | undefined,
  allowed: readonly string[],
): boolean {
  if (!WRITE_METHODS.has(method.toUpperCase()) || origin === undefined) return true;
  return allowed.includes(origin);
}

@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly config: AppConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (!isAllowedOrigin(request.method, request.headers.origin, [this.config.webAppOrigin])) {
      throw new ForbiddenException('request.originNotAllowed');
    }
    return true;
  }
}
