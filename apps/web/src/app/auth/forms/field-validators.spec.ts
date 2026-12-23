import { FormControl, FormGroup } from '@angular/forms';
import { applyFieldErrors } from './apply-field-errors';
import {
  cameroonPhone,
  cleanText,
  emailField,
  lengthBetween,
  newPassword,
  requiredField,
} from './field-validators';

const check = (validator: (c: FormControl) => unknown, value: unknown): unknown =>
  validator(new FormControl(value));

describe('field validators', () => {
  it.each([
    ['', { required: true }],
    ['   ', { required: true }],
    [' a ', null],
  ])('requiredField(%p)', (value, expected) => {
    expect(check(requiredField, value)).toEqual(expected);
  });

  it.each([
    ['', null],
    ['A', { tooShort: true }],
    ['  A   B ', null],
    ['x'.repeat(120), null],
    ['x'.repeat(121), { tooLong: true }],
  ])('lengthBetween(2, 120) on a %#', (value, expected) => {
    expect(check(lengthBetween(2, 120), value)).toEqual(expected);
  });

  it.each([
    ['', null],
    [' Test.Founder@Example.com ', null],
    ['not-an-email', { invalid: true }],
    ['a@b', null],
    ['a b@example.com', { invalid: true }],
    [`${'x'.repeat(250)}@example.com`, { tooLong: true }],
  ])('emailField(%p)', (value, expected) => {
    expect(check(emailField, value)).toEqual(expected);
  });

  it.each([
    ['', null],
    ['+237 6 77 12 34 56', null],
    ['00237 2 22 12 34 56', null],
    ['677123456', { invalid: true }],
    ['+33 6 12 34 56 78', { invalid: true }],
  ])('cameroonPhone(%p)', (value, expected) => {
    expect(check(cameroonPhone, value)).toEqual(expected);
  });

  it.each([
    ['', null],
    ['123456789', { tooShort: true }],
    ['          ', null],
    ['x'.repeat(128), null],
    ['x'.repeat(129), { tooLong: true }],
  ])('newPassword on a %#, without trimming', (value, expected) => {
    expect(check(newPassword, value)).toEqual(expected);
  });

  it('cleans text the way the API stores it', () => {
    expect(cleanText('  Test \n  Founder ')).toBe('Test Founder');
  });
});

describe('applyFieldErrors', () => {
  it('marks the matching controls and counts them', () => {
    const form = new FormGroup({ email: new FormControl(''), password: new FormControl('') });

    const matched = applyFieldErrors(form, { email: ['invalid'], unknownField: ['required'] });

    expect(matched).toBe(1);
    expect(form.controls.email.errors).toEqual({ invalid: true });
    expect(form.controls.email.touched).toBe(true);
    expect(form.controls.password.errors).toBeNull();
  });
});
