import type { INestApplication } from '@nestjs/common';
import type { Queue } from 'bullmq';
import type { Redis } from 'ioredis';
import type { App } from 'supertest/types';
import request from 'supertest';
import { hashToken } from '../src/auth/tokens';
import type { PrismaService } from '../src/prisma/prisma.service';
import { validSignUp } from './factories/sign-up.factory';
import { deleteTestEmails, tokenFrom, waitForEmails } from './support/mailpit';
import { createTestApp, resetDatabase, resetRateLimits, waitForQueueIdle } from './support/test-app';

describe('Email confirmation', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let emailQueue: Queue;
  let rateLimitRedis: Redis;

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(`/api/auth/${path}`).send(body);

  /** Signs up and returns the email address and the token from the confirmation email. */
  async function signUpAndGetToken(
    overrides: Record<string, unknown> = {},
  ): Promise<{ email: string; token: string }> {
    const body = validSignUp(overrides);
    const email = String(body['email']);
    await post('sign-up', body).expect(201);
    const [received] = await waitForEmails(email);
    if (!received) throw new Error('no email');
    return { email, token: tokenFrom(received) };
  }

  async function tokenCount(email: string): Promise<number> {
    return prisma.emailToken.count({ where: { user: { email } } });
  }

  beforeAll(async () => {
    ({ app, prisma, emailQueue, rateLimitRedis } = await createTestApp());
  });

  beforeEach(async () => {
    await waitForQueueIdle(emailQueue);
    await resetDatabase(prisma);
    await resetRateLimits(rateLimitRedis);
  });

  afterAll(async () => {
    await waitForQueueIdle(emailQueue);
    await app.close();
    await deleteTestEmails();
  });

  it('sends a French founder the French email, storing only the token hash', async () => {
    const body = validSignUp({ role: 'founder', locale: 'fr', fullName: 'Ngono Test Claire' });
    const email = String(body['email']);
    await post('sign-up', body).expect(201);

    const [received] = await waitForEmails(email);
    if (!received) throw new Error('no email');
    expect(received.subject).toBe('Confirmez votre adresse e-mail');
    expect(received.text).toContain('Bonjour Ngono Test Claire,');
    expect(received.text).toMatch(/http:\/\/localhost:4200\/verify-email\?token=[A-Za-z0-9_-]{43}/);

    const token = tokenFrom(received);
    const rows = await prisma.emailToken.findMany({ where: { user: { email } } });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.tokenHash).toBe(hashToken(token));
    expect(rows[0]?.tokenHash).not.toContain(token);
  });

  it('sends an English investor the English email', async () => {
    const body = validSignUp({ role: 'investor', locale: 'en' });
    await post('sign-up', body).expect(201);
    const [received] = await waitForEmails(String(body['email']));
    expect(received?.subject).toBe('Confirm your email address');
  });

  it('confirms the email once, then refuses the same link', async () => {
    const { email, token } = await signUpAndGetToken();

    const res = await post('verify-email', { token }).expect(200);
    expect(res.body.data).toMatchObject({ email, emailVerified: true });
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.emailVerifiedAt).not.toBeNull();

    const again = await post('verify-email', { token }).expect(409);
    expect(again.body).toEqual({ error: { code: 'auth.tokenUsed' } });
  });

  it('refuses an expired link', async () => {
    const { email, token } = await signUpAndGetToken();
    await prisma.emailToken.updateMany({
      where: { tokenHash: hashToken(token) },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const res = await post('verify-email', { token }).expect(410);
    expect(res.body).toEqual({ error: { code: 'auth.tokenExpired' } });
    expect((await prisma.user.findUniqueOrThrow({ where: { email } })).emailVerifiedAt).toBeNull();
  });

  it('refuses unknown and malformed tokens', async () => {
    const unknown = await post('verify-email', { token: 'A'.repeat(43) }).expect(404);
    expect(unknown.body).toEqual({ error: { code: 'auth.tokenInvalid' } });

    const malformed = await post('verify-email', { token: 'abc' }).expect(400);
    expect(malformed.body.error).toEqual({ code: 'validation.failed', fields: { token: ['invalid'] } });
  });

  it('answers 204 for an unknown email and sends nothing', async () => {
    await post('verify-email/resend', { email: 'nobody@e2e.example.com' }).expect(204);
    await waitForQueueIdle(emailQueue);
    expect(await prisma.emailToken.count()).toBe(0);
  });

  it('sends nothing within 60 seconds of the last email', async () => {
    const { email } = await signUpAndGetToken();
    const res = await post('verify-email/resend', { email }).expect(204);
    expect(res.text).toBe('');
    await waitForQueueIdle(emailQueue);
    expect(await tokenCount(email)).toBe(1);
  });

  it('sends a new link after 60 seconds, and only the newest link works', async () => {
    const { email, token: first } = await signUpAndGetToken();
    await prisma.emailToken.updateMany({
      where: { tokenHash: hashToken(first) },
      data: { createdAt: new Date(Date.now() - 61_000) },
    });

    await post('verify-email/resend', { email: email.toUpperCase() }).expect(204);
    const emails = await waitForEmails(email, 2);
    const second = emails.map(tokenFrom).find((token) => token !== first);
    if (!second) throw new Error('no second link');

    expect((await post('verify-email', { token: first }).expect(409)).body.error.code).toBe('auth.tokenUsed');
    await post('verify-email', { token: second }).expect(200);
  });

  it('sends nothing to a member who has already confirmed', async () => {
    const { email, token } = await signUpAndGetToken();
    await post('verify-email', { token }).expect(200);
    await prisma.emailToken.updateMany({ data: { createdAt: new Date(Date.now() - 61_000) } });

    await post('verify-email/resend', { email }).expect(204);
    await waitForQueueIdle(emailQueue);
    expect(await tokenCount(email)).toBe(1);
  });

  it('refuses a malformed email on resend', async () => {
    const res = await post('verify-email/resend', { email: 'not-an-email' }).expect(400);
    expect(res.body.error).toEqual({ code: 'validation.failed', fields: { email: ['invalid'] } });
  });
});
