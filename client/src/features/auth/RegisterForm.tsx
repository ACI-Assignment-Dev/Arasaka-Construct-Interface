import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { ApiError } from '../../lib/api'
import { register } from './auth.api'
import { useAuth } from './useAuth'
import styles from '../../styles/Auth.module.css'

export function RegisterForm() {
    const { state } = useAuth()
    const navigate = useNavigate()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    if (state.status === 'authenticated') return <Navigate to="/" replace />
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const password = String(data.get('password'))
        if ([...password].length < 15 || [...password].length > 128) { setError('Password must be 15–128 characters.'); return }
        setBusy(true)
        setError('')
        try {
            await register(String(data.get('username')), String(data.get('name')), password)
            navigate('/login', { replace: true, state: { registered: true } })
        } catch (failure) {
            setError(failure instanceof ApiError && failure.status > 0 && failure.status < 500 ? failure.message : 'Registration unavailable. Try again in a moment.')
        } finally { setBusy(false) }
    }
    return (
        <section className={styles.panel} aria-labelledby="register-heading">
            <div className={styles.heading}><span>PERSONNEL REGISTRATION</span><h2 id="register-heading">Create account</h2></div>
            <form className={styles.form} onSubmit={submit}>
                <p>New accounts receive analyst access at clearance level 1.</p>
                <label htmlFor="name">Display name</label>
                <input id="name" name="name" autoComplete="name" required maxLength={80} />
                <label htmlFor="username">Username</label>
                <input id="username" name="username" autoComplete="username" required minLength={3} maxLength={32} pattern="[a-zA-Z0-9_.\-]{3,32}" autoCapitalize="none" spellCheck={false} aria-describedby="username-help" />
                <small id="username-help">3–32 letters, digits, dots, underscores, or hyphens.</small>
                <label htmlFor="password">Password</label>
                <input id="password" name="password" type="password" autoComplete="new-password" required maxLength={256} aria-describedby="password-help" />
                <small id="password-help">15–128 characters. Spaces are welcome.</small>
                {error && <p className={styles.error} role="alert">{error}</p>}
                <button type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
                <p className={styles.footer}>Already registered? <Link to="/login">Sign in</Link></p>
            </form>
        </section>
    )
}
