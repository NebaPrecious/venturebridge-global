import { commonPasswordCount, hashPassword, isCommonPassword } from './password-policy';

describe('password policy', () => {
  it('loads the bundled list', () => {
    expect(commonPasswordCount()).toBeGreaterThanOrEqual(9000);
  });

  it('finds common passwords whatever their case', () => {
    // Only 51 entries of the list are 10+ characters (the minimum length), e.g. these two.
    expect(isCommonPassword('qwertyuiop')).toBe(true);
    expect(isCommonPassword('QwertyUIOP')).toBe(true);
    expect(isCommonPassword('1234567890')).toBe(true);
    expect(isCommonPassword('vQ7#mL2p!xR9zT4k')).toBe(false);
  });

  it('hashes with argon2id', async () => {
    expect(await hashPassword('a long test passphrase')).toMatch(/^\$argon2id\$/);
  });
});
