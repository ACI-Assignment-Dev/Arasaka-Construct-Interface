import { createHash } from 'node:crypto';
import { RateLimiterMongo, RateLimiterRes } from 'rate-limiter-flexible';
import mongoose from 'mongoose';
import type { Request, RequestHandler } from 'express';
import { AuthError } from '../modules/auth/auth.error';

export function createAuthRateLimits() {
    const limiters = new Map<string, RateLimiterMongo>();
    let client: ReturnType<typeof mongoose.connection.getClient> | undefined;
    function limiter(prefix: string, points: number, duration: number) {
        if (client !== mongoose.connection.getClient()) {
            client = mongoose.connection.getClient();
            limiters.clear();
        }
        let value = limiters.get(prefix);
        if (!value) {
            value = new RateLimiterMongo({ storeClient: mongoose.connection.getClient(), dbName: mongoose.connection.name, tableName: 'auth_attempts', keyPrefix: prefix, points, duration, disableIndexesCreation: true });
            limiters.set(prefix, value);
        }
        return value;
    }
    function key(req: Request, includeUser = false) {
        const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
        return createHash('sha256').update(`${req.ip ?? 'unknown'}:${includeUser ? username : ''}`).digest('hex');
    }
    function guard(prefix: string, points: number, duration: number): RequestHandler {
        return async (req, res, next) => {
            try {
                await limiter(prefix, points, duration).consume(key(req));
                next();
            } catch (error) {
                if (error instanceof RateLimiterRes) {
                    res.set('Retry-After', String(Math.max(1, Math.ceil(error.msBeforeNext / 1000))));
                    return next(new AuthError(429, 'Too many attempts. Try again later'));
                }
                next(new AuthError(503, 'Authentication unavailable'));
            }
        };
    }
    const login: RequestHandler = async (req, res, next) => {
        try {
            const result = await limiter('login_failures', 10, 900).get(key(req, true));
            if (result && result.consumedPoints >= 10) {
                res.set('Retry-After', String(Math.max(1, Math.ceil(result.msBeforeNext / 1000))));
                return next(new AuthError(429, 'Too many attempts. Try again later'));
            }
            next();
        } catch {
            next(new AuthError(503, 'Authentication unavailable'));
        }
    };
    return {
        bootstrap: guard('csrf', 100, 900),
        registration: guard('register', 20, 3600),
        loginIp: guard('login_ip', 100, 900),
        login,
        async failedLogin(req: Request) {
            try {
                await limiter('login_failures', 10, 900).consume(key(req, true));
            } catch (error) {
                if (!(error instanceof RateLimiterRes)) throw new AuthError(503, 'Authentication unavailable');
            }
        },
        async successfulLogin(req: Request) {
            try {
                await limiter('login_failures', 10, 900).delete(key(req, true));
            } catch {
                throw new AuthError(503, 'Authentication unavailable');
            }
        },
    };
}
