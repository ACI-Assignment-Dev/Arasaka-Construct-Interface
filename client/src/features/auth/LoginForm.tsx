import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { ApiError } from '../../lib/api'
import { useAuth } from './useAuth'
import styles from '../../styles/Auth.module.css'

export function LoginForm() {
    const { state, signIn } = useAuth()
    const location = useLocation()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const from: unknown = location.state?.from
    const destination = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && !from.includes('\\') && !from.startsWith('/login') && !from.startsWith('/register') ? from : '/'
    if (state.status === 'authenticated') return <Navigate to={destination} replace />
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setBusy(true)
        setError('')
        try { await signIn(String(data.get('username')), String(data.get('password'))) }
        catch (failure) { setError(failure instanceof ApiError && failure.status > 0 && failure.status < 500 ? failure.message : 'Access service unavailable. Try again in a moment.') }
        finally { setBusy(false) }
    }
    return (
        <section className={styles.panel} aria-labelledby="login-heading">
            <div className={styles.heading}><span>PERSONNEL ACCESS</span><h2 id="login-heading">Authenticate</h2></div>
            <form className={styles.form} onSubmit={submit}>
                <p>Sign in to access the construct archive.</p>
                {location.state?.registered && <p role="status">Account created. Sign in to continue.</p>}
                <label htmlFor="username">Username</label>
                <input id="username" name="username" autoComplete="username" required minLength={3} maxLength={32} autoCapitalize="none" spellCheck={false} />
                <label htmlFor="password">Password</label>
                <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={256} />
                {error && <p className={styles.error} role="alert">{error}</p>}
                <button type="submit" disabled={busy}>{busy ? 'Authenticating…' : 'Sign in'}</button>
                <p className={styles.footer}>New personnel? <Link to="/register">Create an account</Link></p>
            </form>
        </section>
    )
}
