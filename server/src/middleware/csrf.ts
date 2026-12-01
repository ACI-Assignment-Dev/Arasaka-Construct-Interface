import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { AuthError } from '../modules/auth/auth.error';

export function newCsrfToken() {
    return randomBytes(32).toString('hex');
}

export function requireSameOrigin(origin: string): RequestHandler {
    return (req, _res, next) => {
        if (req.headers.origin && req.headers.origin !== origin) return next(new AuthError(403, 'Request origin is not allowed'));
        next();
    };
}

export const requireCsrf: RequestHandler = (req, _res, next) => {
    const token = req.get('X-CSRF-Token');
    const expected = req.session.csrfToken;
    if (!token || !expected || !/^[a-f0-9]{64}$/.test(token) || !timingSafeEqual(Buffer.from(token), Buffer.from(expected))) {
        return next(new AuthError(403, 'Invalid CSRF token'));
    }
    next();
};
