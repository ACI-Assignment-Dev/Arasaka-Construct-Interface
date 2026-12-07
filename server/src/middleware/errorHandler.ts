import type { ErrorRequestHandler } from 'express';
import mongoose from 'mongoose';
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

    if (err instanceof mongoose.Error.ValidationError) {
        const fields = fieldErrors(err);
        res.status(400).json({ error: `Check these fields: ${Object.keys(fields).join(', ')}`, fields });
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

// Mongoose's own messages name the path ("Path `name` is required.") or repeat the value it
// couldn't convert. These shorter ones read well next to a form field.
const TYPE_MESSAGES: Record<string, string> = {
    string: 'Must be text',
    number: 'Must be a number',
    date: 'Must be a date',
    '[string]': 'Must be a list of text',
};

// One message per field: { name: 'Required', integrity: 'integrity must be 100 or less' }
function fieldErrors(error: mongoose.Error.ValidationError) {
    const fields: Record<string, string> = {};
    for (const [path, problem] of Object.entries(error.errors)) {
        const field = path.split('.')[0]; // skills.0 → skills
        if (Object.hasOwn(fields, field)) continue;
        if (problem instanceof mongoose.Error.CastError) fields[field] = TYPE_MESSAGES[problem.kind.toLowerCase()] ?? 'Has the wrong type';
        else if (problem.kind === 'required') fields[field] = 'Required';
        else fields[field] = problem.message;
    }
    return fields;
}