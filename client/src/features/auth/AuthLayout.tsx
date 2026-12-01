import { useState, type ReactNode } from 'react'
import { clearanceFor } from '@aci/shared'
import { AppLayout } from '../../components/layout/AppLayout'
import { useAuth } from './useAuth'
import styles from '../../styles/Auth.module.css'

export function AuthLayout({ children, title, eyebrow }: { children: ReactNode; title?: string; eyebrow?: string }) {
    const { state, signOut } = useAuth()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    async function leave() {
        setBusy(true)
        setError('')
        try { await signOut() } catch { setError('Logout failed. Try again.') } finally { setBusy(false) }
    }
    const identity = state.status === 'authenticated' ? (
        <div className={styles.identity}>
            <strong>{state.session.user.name}</strong>
            <span>{state.session.user.role} / clearance {clearanceFor(state.session.user.role)}</span>
            <button type="button" onClick={leave} disabled={busy}>{busy ? 'Logging out…' : 'Log out'}</button>
            {error && <p role="alert">{error}</p>}
        </div>
    ) : undefined
    return <AppLayout title={title} eyebrow={eyebrow} headerContent={identity}>{children}</AppLayout>
}
