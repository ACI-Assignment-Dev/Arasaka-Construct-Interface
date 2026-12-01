import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';

const options = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;
let dummyHash: Promise<string> | undefined;

export function hashPassword(password: string) {
    return argon2.hash(password, options);
}

export async function verifyPassword(hash: string | undefined, password: string): Promise<boolean> {
    dummyHash ??= hashPassword(randomBytes(32).toString('hex'));
    const valid = await argon2.verify(hash ?? await dummyHash, password);
    return hash !== undefined && valid;
}
