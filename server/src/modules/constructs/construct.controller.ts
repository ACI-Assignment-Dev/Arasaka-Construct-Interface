import type { Request, Response } from 'express';
import { clearanceFor } from '@aci/shared';
import { findVisibleConstructs, findVisibleConstructById } from './construct.service';

export async function listConstructs(req: Request, res: Response) {
    res.json(await findVisibleConstructs(clearanceFor(req.user!.role)));
}

export async function getConstruct(req: Request<{ id: string }>, res: Response) {
    const construct = await findVisibleConstructById(req.params.id, clearanceFor(req.user!.role));
    if (!construct) {
        res.status(404).json({ error: 'Construct not found' });
        return;
    }
    res.json(construct);
}
