import { Router } from 'express';
import { createSessionLoader, type AuthConfig } from '../../config/session';
import { requireCsrf, requireSameOrigin } from '../../middleware/csrf';
import { requireAuth, requireSessionCookie } from '../../middleware/requireAuth';
import { requirePermission } from '../../middleware/requirePermission';
import { validateId } from '../../middleware/validateId';
import { createConstruct, deleteConstruct, getConstruct, listConstructs, updateConstruct } from './construct.controller';

export function createConstructRoutes(config: AuthConfig) {
    const router = Router();
    router.use(requireSessionCookie, createSessionLoader(config), requireAuth(config));
    router.get('/', requirePermission('construct:read'), listConstructs);
    router.get('/:id', requirePermission('construct:read'), validateId, getConstruct);
    router.post('/', requireSameOrigin(config.origin), requireCsrf, requirePermission('construct:create'), createConstruct);
    router.put('/:id', requireSameOrigin(config.origin), requireCsrf, requirePermission('construct:update'), validateId, updateConstruct);
    router.delete('/:id', requireSameOrigin(config.origin), requireCsrf, requirePermission('construct:delete'), validateId, deleteConstruct);
    return router;
}