import type { RequestHandler } from "express";
import { connectToMongo, isMongoConnected } from "../db/mongo";

// Makes sure MongoDB is connected before a route runs its first query.
// On a cold Netlify function nothing has connected yet, so without this the first query would wait 10 seconds for a connection that never starts, and then fails.
export const requireDatabase: RequestHandler = async (_req, res, next) => {
    if (!isMongoConnected()) {
        // Connects on a cold start, or tries again after a failed attempt. Errors are logged in db/mongo.ts.
        await connectToMongo().catch(() => {
        });
    }

    if (!isMongoConnected()) {
        res.status(503).json({ error: 'Database unavailable' });
        return;
    }
    next();
};