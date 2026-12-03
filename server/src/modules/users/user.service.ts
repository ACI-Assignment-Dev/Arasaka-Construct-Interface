import type { PublicUser } from '@aci/shared';
import type { Types } from 'mongoose';
import { User, type UserRecord } from './user.model';

export function publicUser(user: UserRecord & { _id: Types.ObjectId }): PublicUser {
    return {
        _id: user._id.toString(),
        username: user.username,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
    };
}

export function findUserById(id: string) {
    return User.findById(id).lean();
}
