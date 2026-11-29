import { Router } from 'express';
import { requireDatabase } from '../../middleware/requireDatabase';
import { validateId } from '../../middleware/validateId';
import { getConstruct, listConstructs } from './construct.controller';

// Mounted at /api/constructs in app.ts.
export const constructRoutes = Router();

// Every construct route reads or writes MongoDB, connect first.
constructRoutes.use(requireDatabase);

constructRoutes.get('/', listConstructs);
constructRoutes.get('/:id', validateId, getConstruct);
