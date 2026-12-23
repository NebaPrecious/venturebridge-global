import { FIELD_ERROR_CODES } from './api';
import { EMAIL_TOKEN_PURPOSES } from './auth';
import { LOCALES, MEMBER_ROLES } from './member';

describe('shared member types', () => {
  it('lists the roles, locales and field error codes the API uses', () => {
    expect(MEMBER_ROLES).toEqual(['founder', 'investor']);
    expect(LOCALES).toEqual(['fr', 'en']);
    expect(EMAIL_TOKEN_PURPOSES).toEqual(['verify_email']);
    expect(FIELD_ERROR_CODES).toEqual(['required', 'invalid', 'tooShort', 'tooLong', 'common', 'notAllowed']);
  });
});
