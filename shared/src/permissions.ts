export const ROLES = ['analyst', 'netrunner', 'executive'] as const;
export type Role = (typeof ROLES)[number];

export const CLEARANCE: Record<Role, number> = {
    analyst: 1,
    netrunner: 2,
    executive: 3,
};

export function clearanceFor(role: Role): number {
    return Object.hasOwn(CLEARANCE, role) ? CLEARANCE[role] : 0;
}

export const PERMISSIONS = ['construct:read', 'construct:create', 'construct:update', 'construct:delete'] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
    analyst: ['construct:read'],
    netrunner: ['construct:read', 'construct:create', 'construct:update'],
    executive: PERMISSIONS,
};

export function isRole(value: unknown): value is Role {
    return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

export function hasPermission(role: Role, permission: Permission): boolean {
    return isRole(role) && ROLE_PERMISSIONS[role].includes(permission);
}
