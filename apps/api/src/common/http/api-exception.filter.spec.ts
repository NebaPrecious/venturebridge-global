import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { toErrorResult } from './api-exception.filter';

function prismaError(code: string): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('db', { code, clientVersion: 'test' });
}

describe('toErrorResult', () => {
  it('keeps a dotted code from an HttpException', () => {
    expect(toErrorResult(new ConflictException('auth.emailTaken'))).toEqual({
      status: 409,
      body: { error: { code: 'auth.emailTaken' } },
    });
  });

  it('passes validation fields through', () => {
    const exception = new BadRequestException({ code: 'validation.failed', fields: { email: ['invalid'] } });
    expect(toErrorResult(exception).body).toEqual({
      error: { code: 'validation.failed', fields: { email: ['invalid'] } },
    });
  });

  it('gives plain HttpExceptions a status-based code', () => {
    expect(toErrorResult(new NotFoundException()).body.error.code).toBe('resource.notFound');
    expect(toErrorResult(new BadRequestException('Unexpected token } in JSON')).body.error.code).toBe(
      'request.invalid',
    );
  });

  it('maps Prisma unique and not-found errors', () => {
    expect(toErrorResult(prismaError('P2002'))).toEqual({
      status: 409,
      body: { error: { code: 'conflict.duplicate' } },
    });
    expect(toErrorResult(prismaError('P2025')).status).toBe(404);
  });

  it('hides anything unexpected', () => {
    expect(toErrorResult(new Error('secret detail'))).toEqual({
      status: 500,
      body: { error: { code: 'server.unexpected' } },
    });
  });
});
