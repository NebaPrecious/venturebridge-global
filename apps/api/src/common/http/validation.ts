import { BadRequestException, ValidationPipe, type ValidationError } from '@nestjs/common';
import type { FieldErrorCode } from '@vb/shared-types';

/** class-validator constraint names that map to something other than `invalid`. */
const CONSTRAINT_CODES: Partial<Record<string, FieldErrorCode>> = {
  isDefined: 'required',
  isNotEmpty: 'required',
  minLength: 'tooShort',
  maxLength: 'tooLong',
  notCommonPassword: 'common',
  whitelistValidation: 'notAllowed',
};

export type FieldErrors = Partial<Record<string, FieldErrorCode[]>>;

/** Turns class-validator errors into `{ field: [codes] }`. A missing field reports only `required`. */
export function toFieldErrors(errors: readonly ValidationError[], prefix = ''): FieldErrors {
  const fields: FieldErrors = {};
  for (const error of errors) {
    const path = prefix ? `${prefix}.${error.property}` : error.property;
    const codes = new Set(
      Object.keys(error.constraints ?? {}).map((name) => CONSTRAINT_CODES[name] ?? 'invalid'),
    );
    if (codes.size > 0) {
      fields[path] = codes.has('required') ? ['required'] : [...codes];
    }
    Object.assign(fields, toFieldErrors(error.children ?? [], path));
  }
  return fields;
}

export function validationExceptionFactory(errors: ValidationError[]): BadRequestException {
  return new BadRequestException({ code: 'validation.failed', fields: toFieldErrors(errors) });
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    stopAtFirstError: false,
    exceptionFactory: validationExceptionFactory,
  });
}
