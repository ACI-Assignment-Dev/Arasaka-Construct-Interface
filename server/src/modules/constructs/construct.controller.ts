import type { Request, Response } from 'express';
import { findAllConstructs, findConstructById } from './construct.service';

// GET /api/constructs
export async function listConstructs(_req: Request, res: Response) {
    res.json(await findAllConstructs());
}

// GET /api/constructs/:id. validateId has already turned away malformed ids.
export async function getConstruct(req: Request<{ id: string }>, res: Response) {
    const construct = await findConstructById(req.params.id);
    if (!construct) {
        res.status(404).json({ error: 'Construct not found' });
        return;
    }
    res.json(construct);
}