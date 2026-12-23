import { FIELD_ERROR_CODES } from '@vb/shared-types';
import { type TranslationTree, loadTranslation } from '@vb/shared-i18n';
import { fieldErrorKey } from './field-error-key.pipe';

/** Reads a dotted key from a translation tree. */
function lookUp(tree: TranslationTree, key: string): unknown {
  return key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], tree);
}

describe('fieldErrorKey', () => {
  it('is null without errors', () => {
    expect(fieldErrorKey(null, 'email')).toBeNull();
    expect(fieldErrorKey({ somethingElse: true }, 'email')).toBeNull();
  });

  it.each(FIELD_ERROR_CODES)('uses the general message for %s', (code) => {
    expect(fieldErrorKey({ [code]: true }, 'someField')).toBe(`errors.field.${code}`);
  });

  it.each([
    ['role', 'required'],
    ['fullName', 'tooShort'],
    ['email', 'invalid'],
    ['phone', 'invalid'],
    ['password', 'tooShort'],
    ['password', 'common'],
  ])('uses the wording for %s %s', (field, code) => {
    expect(fieldErrorKey({ [code]: true }, field)).toBe(`auth.fieldErrors.${field}.${code}`);
  });

  it('picks the first code in API order', () => {
    expect(fieldErrorKey({ tooLong: true, required: true }, 'fullName')).toBe('errors.field.required');
  });

  it('maps emailTaken to its API message', () => {
    expect(fieldErrorKey({ emailTaken: true, invalid: true }, 'email')).toBe('errors.auth.emailTaken');
  });

  it('only returns keys that exist in both languages', async () => {
    const trees = await Promise.all([loadTranslation('en'), loadTranslation('fr')]);
    const fields = ['role', 'fullName', 'email', 'phone', 'password', 'other'];
    const keys = fields.flatMap((field) =>
      [...FIELD_ERROR_CODES, 'emailTaken'].map((code) => fieldErrorKey({ [code]: true }, field)),
    );

    for (const tree of trees) {
      for (const key of keys) {
        expect([key, typeof lookUp(tree, key ?? '')]).toEqual([key, 'string']);
      }
    }
  });
});
