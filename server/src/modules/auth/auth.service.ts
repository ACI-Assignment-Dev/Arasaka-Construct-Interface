import { isRole } from '@aci/shared';
import { User } from '../users/user.model';
import { publicUser } from '../users/user.service';
import { AuthError } from './auth.error';
import { hashPassword, verifyPassword } from './password';

export function validateCredentials(body: unknown, registration = false) {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new AuthError(400, 'Invalid input');
    const input = body as Record<string, unknown>;
    const allowed = registration ? ['username', 'name', 'password'] : ['username', 'password'];
    if (Object.keys(input).some((key) => !allowed.includes(key))) throw new AuthError(400, 'Unexpected field');
    if (typeof input.username !== 'string' || !/^[a-z0-9_.-]{3,32}$/.test(input.username.trim().toLowerCase())) {
        throw new AuthError(400, 'Username must be 3–32 letters, digits, dots, underscores, or hyphens');
    }
    if (typeof input.password !== 'string' || [...input.password].length < 15 || [...input.password].length > 128) {
        throw new AuthError(400, 'Password must be 15–128 characters');
    }
    if (registration && (typeof input.name !== 'string' || !input.name.trim() || input.name.trim().length > 80)) {
        throw new AuthError(400, 'Display name must be 1–80 characters');
    }
    return { username: input.username.trim().toLowerCase(), password: input.password, name: typeof input.name === 'string' ? input.name.trim() : '' };
}

export async function registerUser(input: ReturnType<typeof validateCredentials>) {
    try {
        const user = await User.create({ username: input.username, name: input.name, passwordHash: await hashPassword(input.password), role: 'analyst' });
        return publicUser(user);
    } catch (error) {
        if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
            throw new AuthError(409, 'Username is already taken');
        }
        throw error;
    }
}

export async function authenticateUser(input: ReturnType<typeof validateCredentials>) {
    const user = await User.findOne({ username: input.username }).select('+passwordHash').lean();
    if (!await verifyPassword(user?.passwordHash, input.password) || !user || !isRole(user.role)) throw new AuthError(401, 'Invalid username or password');
    return publicUser(user);
}
