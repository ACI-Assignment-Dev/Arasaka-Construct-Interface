import { Navigate, Outlet, useLocation } from 'react-router'
import { AppLayout } from '../../components/layout/AppLayout'
import { Spinner } from '../../components/Spinner'
import { ErrorMessage } from '../../components/ErrorMessage'
import { useAuth } from './useAuth'

export function ProtectedRoute() {
    const { state, refresh } = useAuth()
    const location = useLocation()
    if (state.status === 'checking') return <AppLayout><Spinner label="Checking access…" /></AppLayout>
    if (state.status === 'error') return <AppLayout><ErrorMessage title="Access service offline" message="Your session could not be checked. Try again in a moment." onRetry={refresh} /></AppLayout>
    if (state.status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
    return <Outlet key={state.session.user._id + state.session.user.role} />
}
