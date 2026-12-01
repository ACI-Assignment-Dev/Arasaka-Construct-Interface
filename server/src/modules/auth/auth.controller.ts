import type { Request, Response } from 'express';
import { clearSessionCookie, destroySession, saveSession, type AuthConfig } from '../../config/session';
import { newCsrfToken } from '../../middleware/csrf';
import type { createAuthRateLimits } from '../../middleware/authRateLimit';
import { authenticateUser, registerUser, validateCredentials } from './auth.service';
import { AuthError } from './auth.error';

export function createAuthController(config: AuthConfig, limits: ReturnType<typeof createAuthRateLimits>) {
    return {
        async csrf(req: Request, res: Response) {
            req.session.csrfToken ??= newCsrfToken();
            if (!req.session.userId) req.session.cookie.maxAge = config.anonymousMs;
            await saveSession(req);
            res.json({ csrfToken: req.session.csrfToken });
        },
        async register(req: Request, res: Response) {
            res.status(201).json({ user: await registerUser(validateCredentials(req.body, true)) });
        },
        async login(req: Request, res: Response) {
            const input = validateCredentials(req.body);
            let user;
            try {
                user = await authenticateUser(input);
            } catch (error) {
                if (error instanceof AuthError && error.status === 401) await limits.failedLogin(req);
                throw error;
            }
            await limits.successfulLogin(req);
            await new Promise<void>((resolve, reject) => req.session.regenerate((error) => error ? reject(new AuthError(503, 'Authentication unavailable')) : resolve()));
            req.session.userId = user._id;
            req.session.authenticatedAt = Date.now();
            req.session.csrfToken = newCsrfToken();
            req.session.cookie.maxAge = Math.min(config.idleMs, config.absoluteMs);
            await saveSession(req);
            res.json({ user, csrfToken: req.session.csrfToken });
        },
        me(req: Request, res: Response) {
            res.json({ user: req.user, csrfToken: req.session.csrfToken });
        },
        async logout(req: Request, res: Response) {
            await destroySession(req);
            clearSessionCookie(res, config);
            res.sendStatus(204);
        },
    };
}
