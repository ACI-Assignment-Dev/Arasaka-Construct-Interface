import { createContext } from 'react'
import type { AuthSession } from './auth.api'

export type AuthState =
    | { status: 'checking' }
    | { status: 'anonymous' }
    | { status: 'error' }
    | { status: 'authenticated'; session: AuthSession }

export type AuthContextValue = {
    state: AuthState
    refresh: () => void
    signIn: (username: string, password: string) => Promise<void>
    signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
