import session, { type SessionOptions } from 'express-session';
import MongoStore from 'connect-mongo';
import mongoose from 'mongoose';
import type { RequestHandler, Request, Response } from 'express';
import { env, isProduction } from './env';
import { connectToMongo, isMongoConnected } from '../db/mongo';
import { AuthError } from '../modules/auth/auth.error';

export type AuthConfig = {
    secret?: string;
    origin: string;
    secure: boolean;
    trustProxy: number | false;
    idleMs: number;
    absoluteMs: number;
    anonymousMs: number;
    connect: () => Promise<void>;
};

export const defaultAuthConfig: AuthConfig = {
    secret: env.sessionSecret,
    origin: env.appOrigin,
    secure: isProduction || env.hosted,
    trustProxy: env.trustProxy,
    idleMs: 30 * 60_000,
    absoluteMs: 8 * 60 * 60_000,
    anonymousMs: 10 * 60_000,
    connect: async () => {
        if (!isMongoConnected()) await connectToMongo();
        if (!isMongoConnected()) throw new Error('Database unavailable');
    },
};

export const cookieName = 'aci.sid';

export function cookieOptions(config: AuthConfig) {
    return { httpOnly: true, sameSite: 'lax' as const, secure: config.secure, path: '/' };
}

export function clearSessionCookie(res: Response, config: AuthConfig) {
    res.clearCookie(cookieName, cookieOptions(config));
}

export function createSessionLoader(config: AuthConfig): RequestHandler {
    let middleware: RequestHandler | undefined;
    let client: ReturnType<typeof mongoose.connection.getClient> | undefined;
    return async (req, res, next) => {
        try {
            if (!config.secret || Buffer.byteLength(config.secret) < 32) throw new Error('SESSION_SECRET is required');
            const origin = new URL(config.origin);
            if (origin.origin !== config.origin || (config.secure && origin.protocol !== 'https:')) throw new Error('Invalid APP_ORIGIN');
            await config.connect();
            if (!middleware || client !== mongoose.connection.getClient()) {
                client = mongoose.connection.getClient();
                const store = MongoStore.create({ client, dbName: mongoose.connection.name, collectionName: 'sessions', autoRemove: 'disabled', touchAfter: 0 });
                store.on('error', () => console.error('[auth] Session storage unavailable'));
                const options: SessionOptions = { name: cookieName, secret: config.secret, store, resave: false, saveUninitialized: false, rolling: true, cookie: { ...cookieOptions(config), maxAge: config.anonymousMs } };
                middleware = session(options);
            }
            middleware(req, res, (error?: unknown) => {
                if (error) return next(new AuthError(503, 'Authentication unavailable'));
                next();
            });
        } catch {
            next(new AuthError(503, 'Authentication unavailable'));
        }
    };
}

export function saveSession(req: Request): Promise<void> {
    return new Promise((resolve, reject) => req.session.save((error) => error ? reject(new AuthError(503, 'Authentication unavailable')) : resolve()));
}

export function destroySession(req: Request): Promise<void> {
    return new Promise((resolve, reject) => req.session.destroy((error) => error ? reject(new AuthError(503, 'Authentication unavailable')) : resolve()));
}
