import { AppLayout } from '../components/layout/AppLayout'
import { LoginForm } from '../features/auth/LoginForm'

export function LoginPage() {
    return <AppLayout eyebrow="SECURE ACCESS / PERSONNEL" title="Archive Access"><LoginForm /></AppLayout>
}
