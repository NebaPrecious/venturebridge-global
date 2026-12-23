import type { ValidationError } from '@nestjs/common';
import { toFieldErrors, validationExceptionFactory } from './validation';

function error(property: string, constraints: Record<string, string>): ValidationError {
  return { property, constraints, children: [] };
}

describe('toFieldErrors', () => {
  it('maps constraint names to field codes', () => {
    expect(
      toFieldErrors([
        error('password', { minLength: 'm' }),
        error('bio', { maxLength: 'm' }),
        error('secret', { notCommonPassword: 'm' }),
        error('isAdmin', { whitelistValidation: 'm' }),
        error('email', { isEmail: 'm' }),
      ]),
    ).toEqual({
      password: ['tooShort'],
      bio: ['tooLong'],
      secret: ['common'],
      isAdmin: ['notAllowed'],
      email: ['invalid'],
    });
  });

  it('reports only required for a missing field, and no duplicates', () => {
    expect(toFieldErrors([error('role', { isDefined: 'm', isIn: 'm' })])).toEqual({ role: ['required'] });
    expect(toFieldErrors([error('phone', { isString: 'm', matches: 'm' })])).toEqual({ phone: ['invalid'] });
  });

  it('builds the validation.failed body', () => {
    expect(validationExceptionFactory([error('email', { isEmail: 'm' })]).getResponse()).toEqual({
      code: 'validation.failed',
      fields: { email: ['invalid'] },
    });
  });
});
