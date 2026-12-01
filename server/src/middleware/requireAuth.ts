import type { RequestHandler } from 'express';
import { isObjectIdOrHexString } from 'mongoose';
import { isRole } from '@aci/shared';
import { cookieName, clearSessionCookie, destroySession, type AuthConfig } from '../config/session';
import { findUserById, publicUser } from '../modules/users/user.service';
import { AuthError } from '../modules/auth/auth.error';

export const requireSessionCookie: RequestHandler = (req, _res, next) => {
    const present = req.headers.cookie?.split(';').some((value) => value.trim().startsWith(`${cookieName}=`));
    if (!present) return next(new AuthError(401, 'Login required'));
    next();
};

export function requireAuth(config: AuthConfig): RequestHandler {
    return async (req, res, next) => {
        const { userId, authenticatedAt } = req.session;
        if (!userId || !isObjectIdOrHexString(userId) || !authenticatedAt || Date.now() >= authenticatedAt + config.absoluteMs) {
            await destroySession(req);
            clearSessionCookie(res, config);
            throw new AuthError(401, 'Login required');
        }
        let user;
        try {
            user = await findUserById(userId);
        } catch {
            throw new AuthError(503, 'Authentication unavailable');
        }
        if (!user || !isRole(user.role)) {
            await destroySession(req);
            clearSessionCookie(res, config);
            throw new AuthError(401, 'Login required');
        }
        req.user = publicUser(user);
        req.session.cookie.maxAge = Math.min(config.idleMs, authenticatedAt + config.absoluteMs - Date.now());
        next();
    };
}
