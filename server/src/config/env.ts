function readPort(value: string | undefined, fallback: number): number {
    if (value === undefined || value.trim() === '') return fallback;

    const port = Number(value);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error(`PORT must be a whole number from 1 to 65535, but it is "${value}". Check the root .env file.`);
    }
    return port;
}

export const env = {
    port: readPort(process.env.PORT, 3001),
    nodeEnv: process.env.NODE_ENV ?? 'development',
    hosted: process.env.NETLIFY === 'true' && process.env.NETLIFY_DEV !== 'true',
    // Optional here so /api/health still answers when it's missing; db/mongo.ts reports it.
    mongoUri: process.env.MONGO_URI?.trim() || undefined,
    sessionSecret: process.env.SESSION_SECRET?.trim() || undefined,
    appOrigin: process.env.APP_ORIGIN?.trim() || 'http://localhost:8888',
    trustProxy: readProxy(process.env.TRUST_PROXY),
    seedPasswords: {
        analyst: process.env.SEED_ANALYST_PASSWORD,
        netrunner: process.env.SEED_NETRUNNER_PASSWORD,
        executive: process.env.SEED_EXECUTIVE_PASSWORD,
    },
} as const;

export const isProduction = env.nodeEnv === 'production';

function readProxy(value: string | undefined): number | false {
    if (!value || value === '0') return false;
    if (!/^[1-9]\d?$/.test(value)) throw new Error('TRUST_PROXY must be a verified proxy hop count from 0 to 99');
    return Number(value);
}
