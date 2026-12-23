import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { plainToInstance, Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsString, Matches, Max, Min, validateSync } from 'class-validator';

export const NODE_ENVS = ['development', 'test', 'production'] as const;
export type NodeEnv = (typeof NODE_ENVS)[number];

export const EMAIL_TRANSPORTS = ['smtp'] as const;
export type EmailTransport = (typeof EMAIL_TRANSPORTS)[number];

/** BullMQ connection settings, parsed from REDIS_URL so ioredis is never imported directly. */
export interface RedisConnection {
  host: string;
  port: number;
  db: number;
  username?: string;
  password?: string;
}

export const LOG_LEVELS = ['debug', 'log', 'warn', 'error'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

/** Every environment variable the API reads. A new variable is added here, to .env.example and to code-standards.md. */
export class EnvironmentVariables {
  @IsIn(NODE_ENVS)
  readonly NODE_ENV!: NodeEnv;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  readonly PORT!: number;

  @IsIn(LOG_LEVELS)
  readonly LOG_LEVEL!: LogLevel;

  @IsString()
  @Matches(/^postgres(ql)?:\/\//)
  readonly DATABASE_URL!: string;

  @IsString()
  @Matches(/^rediss?:\/\//)
  readonly REDIS_URL!: string;

  /** Scheme and host only, e.g. http://localhost:4200. Used to build email links. */
  @IsString()
  @Matches(/^https?:\/\/[^/]+$/)
  readonly WEB_APP_ORIGIN!: string;

  @IsIn(EMAIL_TRANSPORTS)
  readonly EMAIL_TRANSPORT!: EmailTransport;

  @IsString()
  @IsNotEmpty()
  readonly EMAIL_FROM!: string;

  @IsString()
  @IsNotEmpty()
  readonly SMTP_HOST!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  readonly SMTP_PORT!: number;
}

/**
 * Validates the environment at startup. On failure, throws one error naming the bad variables
 * (never their values), so the API refuses to boot.
 */
export function validateEnv(raw: Record<string, unknown>): EnvironmentVariables {
  const env = plainToInstance(EnvironmentVariables, raw, { enableImplicitConversion: false });
  const errors = validateSync(env, { skipMissingProperties: false });
  if (errors.length > 0) {
    const names = errors.map((error) => error.property).join(', ');
    throw new Error(`Invalid or missing environment variables: ${names}`);
  }
  return env;
}

/** Typed, read-only access to configuration. The only way API code reads the environment. */
@Injectable()
export class AppConfig {
  constructor(private readonly config: ConfigService<EnvironmentVariables, true>) {}

  get nodeEnv(): NodeEnv {
    return this.config.get('NODE_ENV', { infer: true });
  }

  get port(): number {
    return this.config.get('PORT', { infer: true });
  }

  get logLevel(): LogLevel {
    return this.config.get('LOG_LEVEL', { infer: true });
  }

  get databaseUrl(): string {
    return this.config.get('DATABASE_URL', { infer: true });
  }

  get webAppOrigin(): string {
    return this.config.get('WEB_APP_ORIGIN', { infer: true });
  }

  get emailTransport(): EmailTransport {
    return this.config.get('EMAIL_TRANSPORT', { infer: true });
  }

  get emailFrom(): string {
    return this.config.get('EMAIL_FROM', { infer: true });
  }

  get smtpHost(): string {
    return this.config.get('SMTP_HOST', { infer: true });
  }

  get smtpPort(): number {
    return this.config.get('SMTP_PORT', { infer: true });
  }

  get redisConnection(): RedisConnection {
    return parseRedisUrl(this.config.get('REDIS_URL', { infer: true }));
  }
}

/** `redis://user:pass@host:6379/1` → `{ host, port, db, username, password }`. */
export function parseRedisUrl(url: string): RedisConnection {
  const parsed = new URL(url);
  const db = parsed.pathname.length > 1 ? Number(parsed.pathname.slice(1)) : 0;
  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 6379,
    db: Number.isInteger(db) ? db : 0,
    ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
    ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
  };
}
