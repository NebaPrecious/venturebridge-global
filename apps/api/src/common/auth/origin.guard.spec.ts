import { isAllowedOrigin } from './origin.guard';

const allowed = ['http://localhost:4200'];

describe('isAllowedOrigin', () => {
  it('lets reads through from anywhere', () => {
    expect(isAllowedOrigin('GET', 'http://evil.example', allowed)).toBe(true);
  });

  it('allows writes from the web app or with no Origin', () => {
    expect(isAllowedOrigin('POST', 'http://localhost:4200', allowed)).toBe(true);
    expect(isAllowedOrigin('delete', undefined, allowed)).toBe(true);
  });

  it('refuses writes from any other origin', () => {
    expect(isAllowedOrigin('POST', 'http://evil.example', allowed)).toBe(false);
    expect(isAllowedOrigin('PATCH', 'http://localhost:4200/', allowed)).toBe(false);
    expect(isAllowedOrigin('PUT', 'null', allowed)).toBe(false);
  });
});
