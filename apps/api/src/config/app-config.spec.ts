import { validateEnv } from './app-config';

const valid = {
  NODE_ENV: 'test',
  PORT: '3000',
  LOG_LEVEL: 'log',
  DATABASE_URL: 'postgresql://user:s3cret-value@localhost:5433/db',
};

describe('validateEnv', () => {
  it('accepts a complete environment and converts the port', () => {
    expect(validateEnv(valid).PORT).toBe(3000);
  });

  it('names a missing variable without printing any value', () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: undefined, LOG_LEVEL: 'loud' })).toThrow(
      'Invalid or missing environment variables: LOG_LEVEL, DATABASE_URL',
    );
    try {
      validateEnv({ ...valid, PORT: 'not-a-port' });
    } catch (e: unknown) {
      expect(String(e)).not.toContain('s3cret-value');
    }
  });
});
