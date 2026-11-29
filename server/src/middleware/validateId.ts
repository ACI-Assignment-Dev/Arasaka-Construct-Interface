import type { RequestHandler } from "express";
import { isObjectIdOrHexString } from "mongoose";

// Turns away an :id that can't be a MongoDB id (24 hex characters) with a 400, before any query runs.
// Use it on every route with :id in its path.
export const validateId: RequestHandler = (req, res, next) => {
    if (!isObjectIdOrHexString(req.params.id)) {
        res.status(400).json({ error: 'Invalid id' });
        return;
    }
    next();
};