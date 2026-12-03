import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError } from '../../lib/api'
import { currentSession, login, logout } from './auth.api'
import { AuthContext, type AuthState } from './auth.context'

export function AuthProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<AuthState>({ status: 'checking' })
    const generation = useRef(0)
    const refresh = useCallback(() => {
        const request = ++generation.current
        setState({ status: 'checking' })
        currentSession().then((session) => {
            if (request === generation.current) setState({ status: 'authenticated', session })
        }).catch((error: unknown) => {
            if (request === generation.current) setState({ status: error instanceof ApiError && error.status === 401 ? 'anonymous' : 'error' })
        })
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        const request = ++generation.current
        currentSession(controller.signal).then((session) => {
            if (request === generation.current && !controller.signal.aborted) setState({ status: 'authenticated', session })
        }).catch((error: unknown) => {
            if (request === generation.current && !controller.signal.aborted) setState({ status: error instanceof ApiError && error.status === 401 ? 'anonymous' : 'error' })
        })
        function expire() {
            ++generation.current
            setState({ status: 'anonymous' })
        }
        window.addEventListener('aci:unauthorized', expire)
        window.addEventListener('aci:permissions-changed', refresh)
        return () => {
            controller.abort()
            window.removeEventListener('aci:unauthorized', expire)
            window.removeEventListener('aci:permissions-changed', refresh)
        }
    }, [refresh])

    async function signIn(username: string, password: string) {
        const request = ++generation.current
        const session = await login(username, password)
        if (request === generation.current) setState({ status: 'authenticated', session })
    }

    async function signOut() {
        if (state.status !== 'authenticated') return
        const request = ++generation.current
        try {
            await logout(state.session.csrfToken)
        } catch (error) {
            if (!(error instanceof ApiError && error.status === 401)) throw error
        }
        if (request === generation.current) setState({ status: 'anonymous' })
    }

    return <AuthContext.Provider value={{ state, refresh, signIn, signOut }}>{children}</AuthContext.Provider>
}
