import { formatDateTime } from './date-time';

describe('formatDateTime', () => {
  const instant = new Date('2026-12-23T17:20:00Z');

  it('formats in Cameroon time (UTC+1) in each language', () => {
    expect(formatDateTime(instant, 'fr')).toBe('23 décembre 2026 à 18:20');
    expect(formatDateTime(instant, 'en')).toBe('23 December 2026 at 18:20');
  });

  it('has no daylight saving time', () => {
    expect(formatDateTime(new Date('2026-07-01T11:00:00Z'), 'en')).toBe('1 July 2026 at 12:00');
  });
});
