import { Pipe, type PipeTransform } from '@angular/core';
import type { ValidationErrors } from '@angular/forms';
import { FIELD_ERROR_CODES } from '@vb/shared-types';

/** Field and code pairs with their own wording under `auth.fieldErrors.<field>.<code>`. */
const OVERRIDES = new Set([
  'role.required',
  'fullName.tooShort',
  'email.invalid',
  'phone.invalid',
  'password.tooShort',
  'password.common',
]);

/** Errors that are API codes rather than field codes, e.g. `emailTaken` → `errors.auth.emailTaken`. */
const API_CODES: Record<string, string> = { emailTaken: 'errors.auth.emailTaken' };

/** The translation key for a control's first error, or null. Use: `control.errors | fieldErrorKey: 'email'`. */
export function fieldErrorKey(errors: ValidationErrors | null, field: string): string | null {
  if (!errors) return null;
  for (const [name, key] of Object.entries(API_CODES)) {
    if (name in errors) return key;
  }
  const code = FIELD_ERROR_CODES.find((c) => c in errors);
  if (!code) return null;
  return OVERRIDES.has(`${field}.${code}`) ? `auth.fieldErrors.${field}.${code}` : `errors.field.${code}`;
}

@Pipe({ name: 'fieldErrorKey' })
export class FieldErrorKeyPipe implements PipeTransform {
  transform(errors: ValidationErrors | null, field: string): string | null {
    return fieldErrorKey(errors, field);
  }
}
