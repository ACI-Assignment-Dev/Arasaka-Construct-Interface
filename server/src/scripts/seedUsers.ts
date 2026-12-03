import { Types } from 'mongoose';
import { ROLES, type Role } from '@aci/shared';
import { env } from '../config/env';
import { User } from '../modules/users/user.model';
import { hashPassword } from '../modules/auth/password';
import { validateCredentials } from '../modules/auth/auth.service';

const seedIds: Record<Role, string> = {
    analyst: 'ac1000000000000000000001',
    netrunner: 'ac1000000000000000000002',
    executive: 'ac1000000000000000000003',
};

export async function prepareSeedUsers() {
    const users = [];
    for (const role of ROLES) {
        const input = validateCredentials({ username: role, name: role[0].toUpperCase() + role.slice(1), password: env.seedPasswords[role] }, true);
        const existing = await User.findOne({ $or: [{ username: role }, { _id: new Types.ObjectId(seedIds[role]) }] }).lean();
        if (existing) {
            if (existing._id.toString() !== seedIds[role] || existing.username !== role || existing.role !== role) {
                throw new Error(`Seed username or ID conflict for ${role}; resolve it administratively`);
            }
            continue;
        }
        const user = new User({ _id: new Types.ObjectId(seedIds[role]), username: input.username, name: input.name, role, passwordHash: await hashPassword(input.password) });
        await user.validate();
        users.push(user);
    }
    return users;
}

export async function saveSeedUsers(users: Awaited<ReturnType<typeof prepareSeedUsers>>) {
    for (const user of users) await user.save();
    console.log(`[seed] Created ${users.length} user(s); existing accounts preserved`);
}
