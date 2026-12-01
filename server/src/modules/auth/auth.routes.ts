import { Router } from 'express';
import type { AuthConfig } from '../../config/session';
import { createSessionLoader } from '../../config/session';
import { requireAuth, requireSessionCookie } from '../../middleware/requireAuth';
import { requireCsrf, requireSameOrigin } from '../../middleware/csrf';
import { createAuthRateLimits } from '../../middleware/authRateLimit';
import { createAuthController } from './auth.controller';

export function createAuthRoutes(config: AuthConfig) {
    const router = Router();
    const load = createSessionLoader(config);
    const authenticate = requireAuth(config);
    const limits = createAuthRateLimits();
    const controller = createAuthController(config, limits);
    router.use(requireSameOrigin(config.origin));
    router.get('/csrf', load, limits.bootstrap, controller.csrf);
    router.post('/register', load, limits.registration, requireCsrf, controller.register);
    router.post('/login', load, limits.loginIp, requireCsrf, limits.login, controller.login);
    router.get('/me', requireSessionCookie, load, authenticate, controller.me);
    router.post('/logout', requireSessionCookie, load, authenticate, requireCsrf, controller.logout);
    return router;
}
