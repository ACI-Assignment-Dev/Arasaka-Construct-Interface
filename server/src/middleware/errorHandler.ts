import type { ErrorRequestHandler } from 'express';
import { AuthError } from '../modules/auth/auth.error';

// Express 5 sends errors thrown in route handlers (async ones too) here.
// The full error is logged on the server; the client only gets a short JSON message.
type HttpError = Error & { status?: number; statusCode?: number; expose?: boolean };

export const errorHandler: ErrorRequestHandler = (err: HttpError, req, res, next) => {
    if (res.headersSent) {
        next(err);
        return;
    }

    const status = err.status ?? err.statusCode ?? 500;

    if (err instanceof AuthError) {
        res.status(err.status).json({ error: err.message });
        return;
    }

    // Client mistakes that Express already flags, like malformed JSON in the body (400).
    // `expose` is set by Express's own HTTP errors when the message is safe to show.
    if (status >= 400 && status < 500 && err.expose) {
        res.status(status).json({ error: err.message });
        return;
    }


    console.error(`[api] ${req.method} ${req.path} failed (${err.name})`);
    const unavailable = ['MongoServerError', 'MongoNetworkError', 'MongoServerSelectionError', 'MongoNotConnectedError'].includes(err.name);
    res.status(unavailable ? 503 : 500).json({ error: unavailable ? 'Database unavailable' : 'Internal server error' });
};
