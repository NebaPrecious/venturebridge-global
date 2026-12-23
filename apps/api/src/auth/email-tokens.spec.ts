import { createRawToken, hashToken, RAW_TOKEN_PATTERN } from './email-tokens';

describe('email tokens', () => {
  it('hashes with sha256 as lower-case hex', () => {
    expect(hashToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('creates 43-character base64url tokens that do not repeat', () => {
    const tokens = new Set(Array.from({ length: 100 }, () => createRawToken()));
    expect(tokens.size).toBe(100);
    for (const token of tokens) {
      expect(token).toMatch(RAW_TOKEN_PATTERN);
    }
  });
});
