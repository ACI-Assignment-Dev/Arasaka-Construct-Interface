import express from 'express';
import { healthRoutes } from './modules/health/health.routes';
import { createConstructRoutes } from './modules/constructs/construct.routes';
import { createAuthRoutes } from './modules/auth/auth.routes';
import { defaultAuthConfig, type AuthConfig } from './config/session';
import { notFound } from './middleware/notFound';
import { errorHandler } from './middleware/errorHandler';

export function createApp(overrides: Partial<AuthConfig> = {}) {
    const config = { ...defaultAuthConfig, ...overrides };
    const app = express();
    app.disable('x-powered-by');
    app.set('trust proxy', config.trustProxy);
    app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
    app.use(express.json({ limit: '16kb' }));
    app.use('/api/health', healthRoutes);
    app.use('/api/auth', createAuthRoutes(config));
    app.use('/api/constructs', createConstructRoutes(config));
    app.use(notFound);
    app.use(errorHandler);
    return app;
}

export const app = createApp();
