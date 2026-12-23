import { needsRefresh } from './session.service';

describe('needsRefresh', () => {
  const now = new Date('2026-12-23T12:00:00Z');

  it('waits an hour between refreshes', () => {
    expect(needsRefresh(new Date(now.getTime() - 59 * 60 * 1000), now)).toBe(false);
    expect(needsRefresh(new Date(now.getTime() - 60 * 60 * 1000), now)).toBe(true);
  });
});
