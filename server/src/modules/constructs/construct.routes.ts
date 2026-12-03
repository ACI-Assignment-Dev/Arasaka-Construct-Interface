import { Router } from 'express';
import { createSessionLoader, type AuthConfig } from '../../config/session';
import { requireAuth, requireSessionCookie } from '../../middleware/requireAuth';
import { requirePermission } from '../../middleware/requirePermission';
import { validateId } from '../../middleware/validateId';
import { getConstruct, listConstructs } from './construct.controller';

export function createConstructRoutes(config: AuthConfig) {
    const router = Router();
    router.use(requireSessionCookie, createSessionLoader(config), requireAuth(config));
    router.get('/', requirePermission('construct:read'), listConstructs);
    router.get('/:id', requirePermission('construct:read'), validateId, getConstruct);
    return router;
}
