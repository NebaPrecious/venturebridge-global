import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiErrorBody } from '@vb/shared-types';
import type { Response } from 'express';
import { Prisma } from '../../generated/prisma/client';

/** A code like `auth.emailTaken`: lower-case segment, a dot, then more segments. */
const CODE_PATTERN = /^[a-z][a-zA-Z]*(\.[a-z][a-zA-Z]*)+$/;

type ErrorFields = NonNullable<ApiErrorBody['error']['fields']>;

function isErrorFields(value: unknown): value is ErrorFields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

interface ErrorResult {
  status: number;
  body: ApiErrorBody;
}

function codeFromResponse(response: string | object): { code: string; fields?: unknown } | null {
  if (typeof response === 'string') {
    return CODE_PATTERN.test(response) ? { code: response } : null;
  }
  if ('code' in response && typeof response.code === 'string' && CODE_PATTERN.test(response.code)) {
    return { code: response.code, fields: 'fields' in response ? response.fields : undefined };
  }
  if ('message' in response && typeof response.message === 'string' && CODE_PATTERN.test(response.message)) {
    return { code: response.message };
  }
  return null;
}

function defaultCode(status: number): string {
  if (status === 404) return 'resource.notFound';
  if (status === 429) return 'request.rateLimited';
  if (status >= 500) return 'server.unexpected';
  return 'request.invalid';
}

/** Maps any thrown error to the `{ error: { code, fields? } }` envelope. The only place that builds it. */
export function toErrorResult(exception: unknown): ErrorResult {
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const found = codeFromResponse(exception.getResponse());
    const code = found?.code ?? defaultCode(status);
    const fields = found?.fields;
    const error: ApiErrorBody['error'] = isErrorFields(fields) ? { code, fields } : { code };
    return { status, body: { error } };
  }
  if (exception instanceof Prisma.PrismaClientKnownRequestError) {
    if (exception.code === 'P2002') {
      return { status: HttpStatus.CONFLICT, body: { error: { code: 'conflict.duplicate' } } };
    }
    if (exception.code === 'P2025') {
      return { status: HttpStatus.NOT_FOUND, body: { error: { code: 'resource.notFound' } } };
    }
  }
  return { status: HttpStatus.INTERNAL_SERVER_ERROR, body: { error: { code: 'server.unexpected' } } };
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const { status, body } = toErrorResult(exception);
    if (status >= 500) {
      const stack = exception instanceof Error ? exception.stack : String(exception);
      this.logger.error('[ApiExceptionFilter.catch] unexpected error', stack);
    }
    host.switchToHttp().getResponse<Response>().status(status).json(body);
  }
}
