import type { INestApplication } from '@nestjs/common';
import type { Queue } from 'bullmq';
import type { Redis } from 'ioredis';
import type { App } from 'supertest/types';
import request from 'supertest';
import type { PrismaService } from '../src/prisma/prisma.service';
import { validSignUp } from './factories/sign-up.factory';
import { deleteTestEmails } from './support/mailpit';
import { createTestApp, resetDatabase, resetRateLimits, waitForQueueIdle } from './support/test-app';

describe('POST /api/auth/sign-up', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let emailQueue: Queue;
  let rateLimitRedis: Redis;

  const signUp = (body: unknown) =>
    request(app.getHttpServer())
      .post('/api/auth/sign-up')
      .send(body as object);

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

  it('creates a founder with a hashed password and a founder profile', async () => {
    const body = validSignUp({ role: 'founder' });
    const res = await signUp(body).expect(201);

    expect(res.body).toEqual({
      data: {
        id: expect.any(String),
        email: body['email'],
        fullName: body['fullName'],
        phone: body['phone'],
        locale: 'fr',
        emailVerified: false,
        roles: ['founder'],
      },
    });
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: String(body['email']) },
      include: { founderProfile: true, investorProfile: true },
    });
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    expect(user.founderProfile).not.toBeNull();
    expect(user.investorProfile).toBeNull();
  });

  it('creates an investor', async () => {
    const res = await signUp(validSignUp({ role: 'investor', locale: 'en' })).expect(201);
    expect(res.body.data).toMatchObject({ roles: ['investor'], locale: 'en' });
    expect(await prisma.investorProfile.count()).toBe(1);
    expect(await prisma.founderProfile.count()).toBe(0);
  });

  it('normalises email, phone and name', async () => {
    const res = await signUp(
      validSignUp({
        email: '  Marie@E2E.Example.COM ',
        phone: '00237 6 99 12 34 56',
        fullName: '  Test   Member  ',
      }),
    ).expect(201);
    expect(res.body.data).toMatchObject({
      email: 'marie@e2e.example.com',
      phone: '+237699123456',
      fullName: 'Test Member',
    });
  });

  it('refuses an email already in use, whatever the case or role', async () => {
    await signUp(validSignUp({ email: 'taken@e2e.example.com' })).expect(201);

    for (const body of [
      validSignUp({ email: 'taken@e2e.example.com' }),
      validSignUp({ email: 'TAKEN@e2e.example.com', role: 'investor' }),
    ]) {
      const res = await signUp(body).expect(409);
      expect(res.body).toEqual({ error: { code: 'auth.emailTaken' } });
    }
    expect(await prisma.user.count()).toBe(1);
  });

  it('lets only one of two simultaneous sign-ups with the same email through', async () => {
    const statuses = (
      await Promise.all([
        signUp(validSignUp({ email: 'race@e2e.example.com' })),
        signUp(validSignUp({ email: 'race@e2e.example.com', role: 'investor' })),
      ])
    )
      .map((res) => res.status)
      .sort();
    expect(statuses).toEqual([201, 409]);
    expect(await prisma.user.count()).toBe(1);
  });

  it('refuses a short password', async () => {
    const res = await signUp(validSignUp({ password: 'Zq9-xv' })).expect(400);
    expect(res.body).toEqual({ error: { code: 'validation.failed', fields: { password: ['tooShort'] } } });
  });

  it('refuses a common password', async () => {
    const res = await signUp(validSignUp({ password: 'Qwertyuiop' })).expect(400);
    expect(res.body.error.fields).toEqual({ password: ['common'] });
  });

  it('reports each invalid field', async () => {
    const res = await signUp(
      validSignUp({
        role: undefined,
        email: 'not-an-email',
        phone: '+33612345678',
        locale: 'de',
        fullName: '',
      }),
    ).expect(400);
    expect(res.body.error).toEqual({
      code: 'validation.failed',
      fields: {
        role: ['required'],
        fullName: ['required'],
        email: ['invalid'],
        phone: ['invalid'],
        locale: ['invalid'],
      },
    });
  });

  it('refuses fields that are not part of the request', async () => {
    const res = await signUp({ ...validSignUp(), isAdmin: true }).expect(400);
    expect(res.body.error.fields).toEqual({ isAdmin: ['notAllowed'] });
    expect(await prisma.user.count()).toBe(0);
  });

  it('answers malformed JSON with request.invalid', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/sign-up')
      .set('Content-Type', 'application/json')
      .send('{"role": "founder",')
      .expect(400);
    expect(res.body).toEqual({ error: { code: 'request.invalid' } });
  });

  it('answers unknown routes with resource.notFound', async () => {
    const res = await request(app.getHttpServer()).get('/api/nothing-here').expect(404);
    expect(res.body).toEqual({ error: { code: 'resource.notFound' } });
  });

  it('never returns the password or its hash', async () => {
    const res = await signUp(validSignUp()).expect(201);
    expect(res.text).not.toMatch(/password/i);
    expect(res.text).not.toContain('$argon2');
  });
});
