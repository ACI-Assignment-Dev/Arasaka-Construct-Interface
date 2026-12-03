import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import express from 'express';
import serverless from 'serverless-http';
import { randomUUID } from 'node:crypto';
import { ROLES, PERMISSIONS, type Role } from '@aci/shared';
import { createApp } from '../../app';
import { initializeAuthIndexes } from '../../db/indexes';
import { User } from '../users/user.model';
import { Construct } from '../constructs/construct.model';
import { constructSeeds } from '../../scripts/seedConstructs';
import { hashPassword } from './password';
import { requirePermission } from '../../middleware/requirePermission';
import { errorHandler } from '../../middleware/errorHandler';
import { publicUser } from '../users/user.service';
import { defaultAuthConfig, createSessionLoader } from '../../config/session';
import { requireAuth } from '../../middleware/requireAuth';

const database = `aci_auth_test_${randomUUID().replaceAll('-', '')}`;
const uri = `mongodb://127.0.0.1:27017/${database}`;
const password = 'Test access phrase 123!';
const config = { secret: randomUUID() + randomUUID(), origin: 'http://localhost:8888', secure: false, connect: async () => {
    if (mongoose.connection.readyState !== 1) throw new Error('Database unavailable');
} };
const app = createApp(config);
const secondApp = createApp(config);
const sessions = () => mongoose.connection.db!.collection('sessions');
const attempts = () => mongoose.connection.db!.collection('auth_attempts');

function cookie(response: { headers: Record<string, unknown> }) {
    const value = response.headers['set-cookie'] as string[];
    return value[0].split(';')[0];
}

async function bootstrap(target = app) {
    const result = await request(target).get('/api/auth/csrf').expect(200);
    return { cookie: cookie(result), token: result.body.csrfToken as string };
}

async function login(role: string = 'analyst', target = app) {
    const before = await bootstrap(target);
    const result = await request(target).post('/api/auth/login').set('Cookie', before.cookie).set('X-CSRF-Token', before.token).send({ username: role, password }).expect(200);
    return { cookie: cookie(result), token: result.body.csrfToken as string, before, user: result.body.user };
}

async function register(body: object, target = app) {
    const before = await bootstrap(target);
    return request(target).post('/api/auth/register').set('Cookie', before.cookie).set('X-CSRF-Token', before.token).send(body);
}

beforeAll(async () => {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 1500 });
    await initializeAuthIndexes();
    await Construct.init();
    const passwordHash = await hashPassword(password);
    await User.insertMany(ROLES.map((role) => ({ username: role, name: role, role, passwordHash })));
    await Construct.insertMany(constructSeeds);
}, 15_000);

beforeEach(async () => {
    await sessions().deleteMany({});
    await attempts().deleteMany({});
});

afterAll(async () => {
    if (mongoose.connection.name === database && database.startsWith('aci_auth_test_')) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

describe('authentication contract', () => {
    it('keeps health public and exposes no database details', async () => {
        const result = await request(app).get('/api/health').expect(200);
        expect(result.body).toEqual({ status: 'ok' });
        expect(result.headers['cache-control']).toBe('no-store');
    });

    it('rejects every anonymous construct method before validation', async () => {
        for (const method of ['get', 'post', 'put', 'delete'] as const) {
            await request(app)[method]('/api/constructs/not-an-id').expect(401);
        }
        await request(app).get('/api/constructs').expect(401);
        const anonymous = await bootstrap();
        await request(app).get('/api/constructs').set('Cookie', anonymous.cookie).expect(401);
        await request(app).get('/api/constructs').set('Cookie', 'aci.sid=s%3Aforged.signature').expect(401);
    });

    it('creates normalized analyst accounts with private hashes and no login', async () => {
        const result = await register({ username: '  New.User  ', name: ' New User ', password });
        expect(result.status).toBe(201);
        expect(result.body.user).toMatchObject({ username: 'new.user', name: 'New User', role: 'analyst' });
        expect(result.body.user).not.toHaveProperty('passwordHash');
        expect(result.body.user).not.toHaveProperty('password');
        const saved = await User.findOne({ username: 'new.user' }).select('+passwordHash').lean();
        expect(saved!.passwordHash).toMatch(/^\$argon2id\$/);
        expect(saved!.passwordHash).not.toBe(password);
        expect(await User.findOne({ username: 'new.user' }).lean()).not.toHaveProperty('passwordHash');
        await request(app).get('/api/auth/me').set('Cookie', cookie(result)).expect(401);
    });

    it('handles duplicate username races with one success and one conflict', async () => {
        const results = await Promise.all([
            register({ username: 'race.user', name: 'First', password }),
            register({ username: 'RACE.USER', name: 'Second', password }),
        ]);
        expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
        expect(await User.countDocuments({ username: 'race.user' })).toBe(1);
    });

    it('rejects privileged registration fields and operator objects', async () => {
        for (const field of ['role', 'clearance', 'passwordHash', '_id']) {
            expect((await register({ username: 'bad.user', name: 'User', password, [field]: 'executive' })).status).toBe(400);
        }
        expect((await register({ username: { $ne: null }, name: 'User', password })).status).toBe(400);
        expect((await register({ username: 'bad.user', name: 'User', password: { $ne: null } })).status).toBe(400);
        expect(await User.countDocuments({ username: 'bad.user' })).toBe(0);
    });

    it('uses the same error for wrong passwords and unknown users', async () => {
        const before = await bootstrap();
        const responses = [];
        for (const username of ['analyst', 'unknown.user']) {
            responses.push(await request(app).post('/api/auth/login').set('Cookie', before.cookie).set('X-CSRF-Token', before.token).send({ username, password: 'A wrong password phrase' }).expect(401));
        }
        expect(responses[0].body).toEqual({ error: 'Invalid username or password' });
        expect(responses[1].body).toEqual(responses[0].body);
        await request(app).get('/api/auth/me').set('Cookie', before.cookie).expect(401);
    });

    it('rotates session and CSRF token and persists across app instances', async () => {
        const auth = await login();
        expect(auth.cookie).not.toBe(auth.before.cookie);
        expect(auth.token).not.toBe(auth.before.token);
        expect(auth.user).not.toHaveProperty('passwordHash');
        const result = await request(secondApp).get('/api/auth/me').set('Cookie', auth.cookie).expect(200);
        expect(result.body.user._id).toBe(auth.user._id);
        expect(result.headers['set-cookie'][0]).toMatch(/HttpOnly/);
        expect(result.headers['set-cookie'][0]).toMatch(/SameSite=Lax/);
        expect(result.headers['set-cookie'][0]).not.toMatch(/Domain=/);
        await request(app).get('/api/auth/me').set('Cookie', auth.before.cookie).expect(401);
        await request(app).post('/api/auth/logout').set('Cookie', auth.cookie).set('X-CSRF-Token', auth.before.token).expect(403);
    });

    it('destroys sessions on logout and rejects replay', async () => {
        const auth = await login();
        const result = await request(app).post('/api/auth/logout').set('Cookie', auth.cookie).set('X-CSRF-Token', auth.token).expect(204);
        expect(result.headers['set-cookie'][0]).toContain('Expires=Thu, 01 Jan 1970');
        expect(await sessions().countDocuments()).toBe(0);
        await request(secondApp).get('/api/constructs').set('Cookie', auth.cookie).expect(401);
    });

    it('rejects absent and incorrect CSRF tokens and foreign origins', async () => {
        const before = await bootstrap();
        await request(app).post('/api/auth/login').set('Cookie', before.cookie).send({ username: 'analyst', password }).expect(403);
        await request(app).post('/api/auth/login').set('Cookie', before.cookie).set('X-CSRF-Token', 'bad').send({ username: 'analyst', password }).expect(403);
        await request(app).post('/api/auth/login').set('Cookie', before.cookie).set('X-CSRF-Token', before.token).set('Origin', 'https://foreign.example').send({ username: 'analyst', password }).expect(403);
        await request(app).get('/api/auth/csrf').set('Origin', 'https://foreign.example').expect(403);
    });

    it.each(ROLES)('filters list and detail for %s', async (role) => {
        const expected = { analyst: 3, netrunner: 6, executive: 10 };
        const clearance = { analyst: 1, netrunner: 2, executive: 3 };
        const auth = await login(role);
        const result = await request(app).get('/api/constructs?clearance=3&role=executive').set('Cookie', auth.cookie).expect(200);
        expect(result.body).toHaveLength(expected[role]);
        expect(result.body.every((record: { clearanceLevel: number }) => record.clearanceLevel <= clearance[role])).toBe(true);
        const highest = await Construct.findOne({ clearanceLevel: 3 }).lean();
        const detail = await request(app).get(`/api/constructs/${highest!._id}`).set('Cookie', auth.cookie).expect(role === 'executive' ? 200 : 404);
        if (role !== 'executive') {
            const missing = await request(app).get('/api/constructs/000000000000000000000000').set('Cookie', auth.cookie).expect(404);
            expect(detail.body).toEqual(missing.body);
        }
        await request(app).get('/api/constructs/not-an-id').set('Cookie', auth.cookie).expect(400);
    });

    it('uses the current role and rejects deleted users', async () => {
        const user = await User.create({ username: 'role.change', name: 'Role', role: 'executive', passwordHash: await hashPassword(password) });
        const auth = await login('role.change');
        await User.updateOne({ _id: user._id }, { $set: { role: 'analyst' } });
        const result = await request(app).get('/api/constructs').set('Cookie', auth.cookie).expect(200);
        expect(result.body).toHaveLength(3);
        await User.deleteOne({ _id: user._id });
        await request(app).get('/api/auth/me').set('Cookie', auth.cookie).expect(401);
    });

    it('rejects expired store records before TTL deletion', async () => {
        const auth = await login();
        await sessions().updateMany({}, { $set: { expires: new Date(Date.now() - 1000) } });
        expect(await sessions().countDocuments()).toBe(1);
        await request(app).get('/api/auth/me').set('Cookie', auth.cookie).expect(401);
    });

    it('expires an idle session with a short configured lifetime', async () => {
        const target = createApp({ ...config, idleMs: 120 });
        const auth = await login('analyst', target);
        await new Promise((resolve) => setTimeout(resolve, 200));
        await request(target).get('/api/auth/me').set('Cookie', auth.cookie).expect(401);
    });

    it('preserves spaces and Unicode in passwords', async () => {
        const specialPassword = '  a long phrase with 🌙  ';
        expect((await register({ username: 'unicode.user', name: 'Unicode', password: specialPassword })).status).toBe(201);
        const before = await bootstrap();
        await request(app).post('/api/auth/login').set('Cookie', before.cookie).set('X-CSRF-Token', before.token).send({ username: 'unicode.user', password: specialPassword }).expect(200);
    });

    it('enforces an absolute deadline even with an unexpired store record', async () => {
        const auth = await login();
        const doc = await sessions().findOne({});
        const payload = JSON.parse(doc!.session);
        payload.authenticatedAt = Date.now() - 9 * 60 * 60_000;
        await sessions().updateOne({ _id: doc!._id }, { $set: { session: JSON.stringify(payload) } });
        await request(app).get('/api/auth/me').set('Cookie', auth.cookie).expect(401);
    });

    it('limits failed logins across app instances', async () => {
        const before = await bootstrap();
        for (let i = 0; i < 10; i++) {
            await request(i % 2 ? app : secondApp).post('/api/auth/login').set('Cookie', before.cookie).set('X-CSRF-Token', before.token).send({ username: 'analyst', password: 'A wrong password phrase' }).expect(401);
        }
        const result = await request(secondApp).post('/api/auth/login').set('Cookie', before.cookie).set('X-CSRF-Token', before.token).send({ username: 'analyst', password }).expect(429);
        expect(Number(result.headers['retry-after'])).toBeGreaterThan(0);
    });

    it('fails closed during storage outages and recovers', async () => {
        let available = true;
        const target = createApp({ ...config, connect: async () => { if (!available) throw new Error('Offline'); } });
        const auth = await login('analyst', target);
        available = false;
        await request(target).get('/api/constructs').set('Cookie', auth.cookie).expect(503);
        await request(target).post('/api/auth/logout').set('Cookie', auth.cookie).set('X-CSRF-Token', auth.token).expect(503);
        await request(target).get('/api/constructs').expect(401);
        available = true;
        await request(target).get('/api/constructs').set('Cookie', auth.cookie).expect(200);
    });

    it('reuses persisted sessions after recreating the database connection', async () => {
        const auth = await login();
        await mongoose.disconnect();
        await request(app).get('/api/constructs').set('Cookie', auth.cookie).expect(503);
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 1500 });
        await request(app).get('/api/auth/me').set('Cookie', auth.cookie).expect(200);
        await request(app).get('/api/constructs').set('Cookie', auth.cookie).expect(200);
        await bootstrap();
    });

    it('does not cache a failed session initialization', async () => {
        let available = false;
        const target = createApp({ ...config, connect: async () => { if (!available) throw new Error('Offline'); } });
        await request(target).get('/api/auth/csrf').expect(503);
        available = true;
        await request(target).get('/api/auth/csrf').expect(200);
    });

    it('refuses authentication when the secret is missing', async () => {
        await request(createApp({ ...config, secret: undefined })).get('/api/auth/csrf').expect(503);
    });

    it('sets Secure cookies through the serverless adapter without trusting supplied IP headers', async () => {
        const handler = serverless(createApp({ ...config, secure: true, origin: 'https://archive.example' }));
        const response = await handler({ httpMethod: 'GET', path: '/api/auth/csrf', headers: { host: 'archive.example', 'x-forwarded-for': 'attacker.example' }, body: '', requestContext: { identity: { sourceIp: '192.0.2.1' } } }, {}) as { multiValueHeaders: Record<string, string[]>; statusCode: number };
        expect(response.statusCode).toBe(200);
        const cookies = response.multiValueHeaders['set-cookie'];
        expect(cookies[0]).toContain('Secure');
        expect(cookies[0]).toContain('HttpOnly');
    });
});

describe('action permission guards', () => {
    for (const role of ROLES) {
        it.each(PERMISSIONS)(`${role} permission %s`, async (permission) => {
            const user = await User.findOne({ username: role }).lean();
            const target = express();
            target.use((req, _res, next) => { req.user = publicUser(user!); next(); });
            target.post('/action', requirePermission(permission), (_req, res) => res.sendStatus(204));
            target.use(errorHandler);
            const allowed: Record<Role, string[]> = { analyst: ['construct:read'], netrunner: ['construct:read', 'construct:create', 'construct:update'], executive: [...PERMISSIONS] };
            await request(target).post('/action').expect(allowed[role].includes(permission) ? 204 : 403);
        });
    }

    it('requires authentication before permission checks', async () => {
        const target = express();
        target.post('/action', requirePermission('construct:create'), (_req, res) => res.sendStatus(204));
        target.use(errorHandler);
        await request(target).post('/action').expect(401);
    });

    it('denies an invalid database role', async () => {
        const user = await User.create({ username: 'invalid.role', name: 'Invalid', passwordHash: await hashPassword(password), role: 'analyst' });
        const auth = await login('invalid.role');
        await User.collection.updateOne({ _id: user._id }, { $set: { role: 'invalid' } });
        const target = express();
        const fullConfig = { ...defaultAuthConfig, ...config };
        target.use(createSessionLoader(fullConfig), requireAuth(fullConfig));
        target.get('/', (_req, res) => res.sendStatus(204));
        target.use(errorHandler);
        await request(target).get('/').set('Cookie', auth.cookie).expect(401);
    });
});
