import { parseRedisUrl, validateEnv } from './app-config';

const valid = {
  NODE_ENV: 'test',
  PORT: '3000',
  LOG_LEVEL: 'log',
  DATABASE_URL: 'postgresql://user:s3cret-value@localhost:5433/db',
  REDIS_URL: 'redis://localhost:6379/0',
  WEB_APP_ORIGIN: 'http://localhost:4200',
  EMAIL_TRANSPORT: 'smtp',
  EMAIL_FROM: 'VentureBridge Global <no-reply@example.com>',
  SMTP_HOST: 'localhost',
  SMTP_PORT: '1025',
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

  it('refuses an origin with a path or trailing slash, and unknown email transports', () => {
    expect(() => validateEnv({ ...valid, WEB_APP_ORIGIN: 'http://localhost:4200/' })).toThrow(
      'WEB_APP_ORIGIN',
    );
    expect(() => validateEnv({ ...valid, EMAIL_TRANSPORT: 'sendgrid' })).toThrow('EMAIL_TRANSPORT');
  });
});

describe('parseRedisUrl', () => {
  it('reads host, port, database and credentials', () => {
    expect(parseRedisUrl('redis://localhost:6379/1')).toEqual({ host: 'localhost', port: 6379, db: 1 });
    expect(parseRedisUrl('redis://user:p%40ss@cache:6380')).toEqual({
      host: 'cache',
      port: 6380,
      db: 0,
      username: 'user',
      password: 'p@ss',
    });
  });
});
