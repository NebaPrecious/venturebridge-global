import type { INestApplication } from '@nestjs/common';
import type { Queue } from 'bullmq';
import type { Redis } from 'ioredis';
import type { App } from 'supertest/types';
import request from 'supertest';
import { hashToken } from '../src/auth/tokens';
import type { PrismaService } from '../src/prisma/prisma.service';
import { validSignUp } from './factories/sign-up.factory';
import { cookieValue, setCookieLine } from './support/cookies';
import { deleteTestEmails, emailsTo, tokenFrom, waitForEmails } from './support/mailpit';
import { ProbeController } from './support/probe.controller';
import { createTestApp, resetDatabase, resetRateLimits, waitForQueueIdle } from './support/test-app';

const SESSION = '__Host-vb_session';
const DEVICE = 'vb_device';
const PASSWORD = 'a long test passphrase';

describe('Sign-in and sessions', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let emailQueue: Queue;
  let rateLimitRedis: Redis;

  const server = () => app.getHttpServer();
  const signIn = (email: string, password = PASSWORD, cookies: string[] = []) =>
    request(server()).post('/api/auth/sign-in').set('Cookie', cookies).send({ email, password });
  const withSession = (token: string, extra: string[] = []) => [`${SESSION}=${token}`, ...extra];

  async function newMember(
    overrides: Record<string, unknown> = {},
  ): Promise<{ email: string; userId: string }> {
    const body = validSignUp(overrides);
    const res = await request(server()).post('/api/auth/sign-up').send(body).expect(201);
    return { email: String(body['email']), userId: String(res.body.data.id) };
  }

  async function confirm(email: string): Promise<void> {
    const [received] = await waitForEmails(email);
    if (!received) throw new Error('no confirmation email');
    await request(server())
      .post('/api/auth/verify-email')
      .send({ token: tokenFrom(received) })
      .expect(200);
  }

  async function sessionFor(
    email: string,
    cookies: string[] = [],
  ): Promise<{ token: string; device: string }> {
    const res = await signIn(email, PASSWORD, cookies).expect(200);
    const deviceLine = setCookieLine(res, DEVICE);
    const device = deviceLine
      ? cookieValue(res, DEVICE)
      : (cookies.find((c) => c.startsWith(`${DEVICE}=`)) ?? '').slice(DEVICE.length + 1);
    return { token: cookieValue(res, SESSION), device };
  }

  beforeAll(async () => {
    ({ app, prisma, emailQueue, rateLimitRedis } = await createTestApp({ controllers: [ProbeController] }));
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

  it('signs in an unconfirmed member with secure session and device cookies', async () => {
    const { email } = await newMember({ role: 'founder' });
    const res = await signIn(email).expect(200);

    expect(res.body.data).toMatchObject({ email, emailVerified: false, access: ['signed_in', 'founder'] });
    expect(setCookieLine(res, SESSION)).toMatch(
      /^__Host-vb_session=[A-Za-z0-9_-]{43}; Max-Age=2592000; Path=\/; Expires=[^;]+; HttpOnly; Secure; SameSite=Lax$/,
    );
    expect(setCookieLine(res, DEVICE)).toMatch(
      /^vb_device=[A-Za-z0-9_-]{43}; Max-Age=34560000; Path=\/; Expires=[^;]+; HttpOnly; Secure; SameSite=Lax$/,
    );
    const token = cookieValue(res, SESSION);
    const stored = await prisma.session.findFirstOrThrow();
    expect(stored.tokenHash).toBe(hashToken(token));
    expect(stored.deviceIdHash).toBe(hashToken(cookieValue(res, DEVICE)));
  });

  it('answers /me with a session and 401 without one', async () => {
    const { email } = await newMember({ role: 'investor' });
    const { token } = await sessionFor(email);

    const me = await request(server()).get('/api/me').set('Cookie', withSession(token)).expect(200);
    expect(me.body.data).toMatchObject({ email, roles: ['investor'], access: ['signed_in'] });

    for (const cookies of [[], withSession('A'.repeat(43)), withSession('not-a-token')]) {
      const res = await request(server()).get('/api/me').set('Cookie', cookies).expect(401);
      expect(res.body).toEqual({ error: { code: 'auth.unauthenticated' } });
    }
  });

  it('keeps unconfirmed members out of protected routes until they confirm', async () => {
    const { email } = await newMember();
    const { token } = await sessionFor(email);

    const blocked = await request(server())
      .get('/api/test-probe')
      .set('Cookie', withSession(token))
      .expect(403);
    expect(blocked.body).toEqual({ error: { code: 'auth.emailNotVerified' } });

    await confirm(email);
    await request(server()).get('/api/test-probe').set('Cookie', withSession(token)).expect(200);
    const me = await request(server()).get('/api/me').set('Cookie', withSession(token)).expect(200);
    expect(me.body.data.access).toEqual(['signed_in', 'email_verified', 'founder']);
  });

  it('locks an account after 5 wrong passwords, even for the right one', async () => {
    const { email } = await newMember();
    for (let i = 0; i < 5; i += 1) {
      const res = await signIn(email, 'wrong password here').expect(401);
      expect(res.body).toEqual({ error: { code: 'auth.invalidCredentials' } });
    }
    const locked = await signIn(email).expect(429);
    expect(locked.body).toEqual({ error: { code: 'auth.tooManyAttempts' } });
  });

  it('answers an unknown email exactly like a wrong password', async () => {
    const res = await signIn('nobody@e2e.example.com').expect(401);
    expect(res.body).toEqual({ error: { code: 'auth.invalidCredentials' } });
  });

  it('limits failures per IP to 20 in 15 minutes', async () => {
    for (let i = 0; i < 20; i += 1) {
      await signIn(`nobody${String(i)}@e2e.example.com`).expect(401);
    }
    await signIn('someone-else@e2e.example.com').expect(429);
  });

  it('clears the account count after a successful sign-in', async () => {
    const { email } = await newMember();
    for (let i = 0; i < 4; i += 1) await signIn(email, 'wrong password here').expect(401);
    await signIn(email).expect(200);
    await signIn(email, 'wrong password here').expect(401);
  });

  it('signs out this session and clears the cookie', async () => {
    const { email } = await newMember();
    const { token } = await sessionFor(email);

    const res = await request(server())
      .post('/api/auth/sign-out')
      .set('Cookie', withSession(token))
      .expect(204);
    expect(setCookieLine(res, SESSION)).toMatch(/^__Host-vb_session=; Path=\/; Expires=Thu, 01 Jan 1970/);
    await request(server()).get('/api/me').set('Cookie', withSession(token)).expect(401);
  });

  it('signs out everywhere', async () => {
    const { email } = await newMember();
    const first = await sessionFor(email);
    const second = await sessionFor(email, [`${DEVICE}=${first.device}`]);

    await request(server())
      .post('/api/auth/sign-out-everywhere')
      .set('Cookie', withSession(first.token))
      .expect(204);
    for (const token of [first.token, second.token]) {
      await request(server()).get('/api/me').set('Cookie', withSession(token)).expect(401);
    }
  });

  it('extends a session at most once an hour', async () => {
    const { email } = await newMember();
    const { token } = await sessionFor(email);
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    await prisma.session.updateMany({
      data: { lastSeenAt: twoHoursAgo, expiresAt: new Date(Date.now() + 1000 * 60) },
    });

    const refreshed = await request(server()).get('/api/me').set('Cookie', withSession(token)).expect(200);
    expect(setCookieLine(refreshed, SESSION)).toContain('Max-Age=2592000');
    const session = await prisma.session.findFirstOrThrow();
    expect(session.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * 24 * 60 * 60 * 1000);

    const again = await request(server()).get('/api/me').set('Cookie', withSession(token)).expect(200);
    expect(setCookieLine(again, SESSION)).toBeUndefined();
  });

  it('refuses expired and revoked sessions', async () => {
    const { email } = await newMember();
    const expired = await sessionFor(email);
    await prisma.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    await request(server()).get('/api/me').set('Cookie', withSession(expired.token)).expect(401);

    const revoked = await sessionFor(email, [`${DEVICE}=${expired.device}`]);
    await prisma.session.updateMany({
      where: { tokenHash: hashToken(revoked.token) },
      data: { revokedAt: new Date() },
    });
    await request(server()).get('/api/me').set('Cookie', withSession(revoked.token)).expect(401);
  });

  it('refuses writes from another origin, and allows ours or none', async () => {
    const { email } = await newMember();
    const evil = await request(server())
      .post('/api/auth/sign-in')
      .set('Origin', 'http://evil.example')
      .send({ email, password: PASSWORD })
      .expect(403);
    expect(evil.body).toEqual({ error: { code: 'request.originNotAllowed' } });

    await request(server())
      .post('/api/auth/sign-in')
      .set('Origin', 'http://localhost:4200')
      .send({ email, password: PASSWORD })
      .expect(200);
    await signIn(email).expect(200);
  });

  it('alerts only for a device the account has never used, never on the first sign-in', async () => {
    const { email } = await newMember({ locale: 'fr' });
    const alerts = async () =>
      (await emailsTo(email)).filter((m) => m.subject === 'Nouvelle connexion à votre compte');

    const first = await sessionFor(email);
    await waitForQueueIdle(emailQueue);
    expect(await alerts()).toHaveLength(0);

    await sessionFor(email, [`${DEVICE}=${first.device}`]);
    await waitForQueueIdle(emailQueue);
    expect(await alerts()).toHaveLength(0);

    const second = await sessionFor(email);
    await waitForEmails(email, 2);
    const received = await alerts();
    expect(received).toHaveLength(1);
    expect(received[0]?.text).toContain('(heure du Cameroun)');

    await sessionFor(email, [`${DEVICE}=${second.device}`]);
    await waitForQueueIdle(emailQueue);
    expect(await alerts()).toHaveLength(1);
  });

  it('refuses a disabled member, and ends their existing sessions', async () => {
    const { email, userId } = await newMember();
    const { token } = await sessionFor(email);
    await prisma.user.update({ where: { id: userId }, data: { disabledAt: new Date() } });

    const res = await signIn(email).expect(403);
    expect(res.body).toEqual({ error: { code: 'auth.accountDisabled' } });
    await request(server()).get('/api/me').set('Cookie', withSession(token)).expect(401);
  });

  it('limits sign-up and resend to 10 per hour per IP', async () => {
    for (let i = 0; i < 10; i += 1) {
      await request(server()).post('/api/auth/sign-up').send(validSignUp()).expect(201);
    }
    const signUp = await request(server()).post('/api/auth/sign-up').send(validSignUp()).expect(429);
    expect(signUp.body).toEqual({ error: { code: 'request.rateLimited' } });
    expect(Number(signUp.headers['retry-after'])).toBeGreaterThan(0);

    for (let i = 0; i < 10; i += 1) {
      await request(server())
        .post('/api/auth/verify-email/resend')
        .send({ email: 'nobody@e2e.example.com' })
        .expect(204);
    }
    const resend = await request(server())
      .post('/api/auth/verify-email/resend')
      .send({ email: 'nobody@e2e.example.com' })
      .expect(429);
    expect(resend.body).toEqual({ error: { code: 'request.rateLimited' } });
  });

  it('sends the helmet security headers', async () => {
    const res = await request(server()).get('/api/me');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
