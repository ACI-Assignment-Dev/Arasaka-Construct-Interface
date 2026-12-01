import type { Role } from './permissions';

export type PublicUser = {
    _id: string;
    username: string;
    name: string;
    role: Role;
    createdAt: string;
    updatedAt: string;
};
