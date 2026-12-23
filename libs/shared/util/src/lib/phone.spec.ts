import { normaliseCameroonPhone } from './phone';

describe('normaliseCameroonPhone', () => {
  it.each([
    ['+237 699 12 34 56', '+237699123456'],
    ['00237699123456', '+237699123456'],
    ['00237 6 99 12 34 56', '+237699123456'],
    ['+237222123456', '+237222123456'],
  ])('normalises %s', (input, expected) => {
    expect(normaliseCameroonPhone(input)).toBe(expected);
  });

  it.each(['699123456', '+237599123456', '+33612345678', '+2376991234567', ''])('rejects %s', (input) => {
    expect(normaliseCameroonPhone(input)).toBeNull();
  });
});
