import type { Request, Response } from 'express';
import { CONSTRUCT_INPUT_FIELDS, clearanceFor } from '@aci/shared';
import { deleteVisibleConstruct, findVisibleConstructs, findVisibleConstructById, insertConstruct, updateVisibleConstruct } from './construct.service';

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

export async function createConstruct(req: Request, res: Response) {
    const problem = checkConstructBody(req.body);
    if (problem) {
        res.status(400).json({ error: problem });
        return;
    }
    res.status(201).json(await insertConstruct(req.body, req.user!));
}

export async function updateConstruct(req: Request<{ id: string }>, res: Response) {
    const problem = checkConstructBody(req.body);
    if (problem) {
        res.status(400).json({ error: problem });
        return;
    }
    const construct = await updateVisibleConstruct(req.params.id, req.body, req.user!);
    if (!construct) {
        res.status(404).json({ error: 'Construct not found' });
        return;
    }
    res.json(construct);
}

export async function deleteConstruct(req: Request<{ id: string }>, res: Response) {
    const deleted = await deleteVisibleConstruct(req.params.id, clearanceFor(req.user!.role));
    if (!deleted) {
        res.status(404).json({ error: 'Construct not found' });
        return;
    }
    res.sendStatus(204);
}

function checkConstructBody(body: unknown) {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) return 'Send the construct as a JSON object';
    const allowed: readonly string[] = CONSTRUCT_INPUT_FIELDS;
    const unexpected = Object.keys(body).filter((field) => !allowed.includes(field));
    if (unexpected.length > 0) return `Unexpected field: ${unexpected.join(', ')}`;
    return undefined;
}