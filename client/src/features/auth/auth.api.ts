import type { PublicUser } from '@aci/shared'
import { apiFetch } from '../../lib/api'

export type AuthSession = { user: PublicUser; csrfToken: string }

export function currentSession(signal?: AbortSignal) {
    return apiFetch<AuthSession>('/api/auth/me', { signal })
}

export function csrfToken() {
    return apiFetch<{ csrfToken: string }>('/api/auth/csrf')
}

export async function login(username: string, password: string) {
    const { csrfToken: token } = await csrfToken()
    return apiFetch<AuthSession>('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
        body: JSON.stringify({ username, password }),
    })
}

export async function register(username: string, name: string, password: string) {
    const { csrfToken: token } = await csrfToken()
    return apiFetch<{ user: PublicUser }>('/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
        body: JSON.stringify({ username, name, password }),
    })
}

export function logout(token: string) {
    return apiFetch<void>('/api/auth/logout', { method: 'POST', headers: { 'X-CSRF-Token': token } })
}
