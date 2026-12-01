import { hasPermission, type Permission } from '@aci/shared';
import type { RequestHandler } from 'express';
import { AuthError } from '../modules/auth/auth.error';

export function requirePermission(permission: Permission): RequestHandler {
    return (req, _res, next) => {
        if (!req.user) return next(new AuthError(401, 'Login required'));
        if (!hasPermission(req.user.role, permission)) return next(new AuthError(403, 'Permission denied'));
        next();
    };
}
