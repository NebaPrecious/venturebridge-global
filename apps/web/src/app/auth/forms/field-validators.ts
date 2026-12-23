import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import type { FieldErrorCode } from '@vb/shared-types';
import { normaliseCameroonPhone } from '@vb/shared-util';

/**
 * Client checks that mirror the API DTOs. Each error is named by its API field code, so client and server
 * errors share one set of messages. The API stays the authority.
 */
type CodeErrors = Partial<Record<FieldErrorCode, true>>;

export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;
const EMAIL_MAX_LENGTH = 254;
// The pattern Angular's Validators.email uses (WHATWG), applied to the trimmed value.
const EMAIL_PATTERN =
  /^(?=.{1,254}$)(?=.{1,64}@)[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

function text(control: AbstractControl): string {
  const value: unknown = control.value;
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

function result(errors: CodeErrors): ValidationErrors | null {
  return Object.keys(errors).length > 0 ? errors : null;
}

export const requiredField: ValidatorFn = (control) => (text(control) === '' ? { required: true } : null);

export function lengthBetween(min: number, max: number): ValidatorFn {
  return (control) => {
    const value = text(control);
    if (value === '') return null;
    return result(value.length < min ? { tooShort: true } : value.length > max ? { tooLong: true } : {});
  };
}

export const emailField: ValidatorFn = (control) => {
  const value = text(control);
  if (value === '') return null;
  if (value.length > EMAIL_MAX_LENGTH) return { tooLong: true };
  return EMAIL_PATTERN.test(value) ? null : { invalid: true };
};

export const cameroonPhone: ValidatorFn = (control) => {
  const value = text(control);
  if (value === '') return null;
  return normaliseCameroonPhone(value) === null ? { invalid: true } : null;
};

/** Passwords are not trimmed: spaces count. */
export const newPassword: ValidatorFn = (control) => {
  const value: unknown = control.value;
  if (typeof value !== 'string' || value === '') return null;
  return result(
    value.length < PASSWORD_MIN_LENGTH
      ? { tooShort: true }
      : value.length > PASSWORD_MAX_LENGTH
        ? { tooLong: true }
        : {},
  );
};

/** Trimmed, single-spaced text, as the API stores it. */
export function cleanText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}
