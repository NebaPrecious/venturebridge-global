import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { Redis } from 'ioredis';
import { RATE_LIMIT_REDIS } from '../common/redis/redis.module';
import { hashToken } from './tokens';

export const MAX_FAILURES_PER_ACCOUNT = 5;
export const MAX_FAILURES_PER_IP = 20;
const WINDOW_SECONDS = 15 * 60;

/**
 * Counts failed sign-ins in fixed 15-minute windows, per account and per IP.
 * The account key holds a hash of the email, so no address is stored in Redis.
 */
@Injectable()
export class SignInAttemptsService {
  constructor(@Inject(RATE_LIMIT_REDIS) private readonly redis: Redis) {}

  private keys(email: string, ip: string): { account: string; ip: string } {
    return { account: `signin-fail:acct:${hashToken(email)}`, ip: `signin-fail:ip:${ip}` };
  }

  async assertAllowed(email: string, ip: string): Promise<void> {
    const keys = this.keys(email, ip);
    const [ipCount, accountCount] = await this.redis.mget(keys.ip, keys.account);
    if (
      Number(ipCount ?? 0) >= MAX_FAILURES_PER_IP ||
      Number(accountCount ?? 0) >= MAX_FAILURES_PER_ACCOUNT
    ) {
      throw new HttpException('auth.tooManyAttempts', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  async recordFailure(email: string, ip: string): Promise<void> {
    const keys = this.keys(email, ip);
    await this.redis
      .multi()
      .incr(keys.account)
      .expire(keys.account, WINDOW_SECONDS, 'NX')
      .incr(keys.ip)
      .expire(keys.ip, WINDOW_SECONDS, 'NX')
      .exec();
  }

  async clearAccount(email: string): Promise<void> {
    await this.redis.del(this.keys(email, '').account);
  }
}
