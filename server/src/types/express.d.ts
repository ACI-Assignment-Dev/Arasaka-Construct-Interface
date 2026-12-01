import type { PublicUser } from '@aci/shared';
import 'express-session';

declare module 'express-session' {
    interface SessionData {
        userId?: string;
        authenticatedAt?: number;
        csrfToken?: string;
    }
}

declare global {
    namespace Express {
        interface Request {
            user?: PublicUser;
        }
    }
}
