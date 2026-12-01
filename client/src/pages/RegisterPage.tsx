import { AppLayout } from '../components/layout/AppLayout'
import { RegisterForm } from '../features/auth/RegisterForm'

export function RegisterPage() {
    return <AppLayout eyebrow="SECURE ACCESS / ENROLLMENT" title="Personnel Registration"><RegisterForm /></AppLayout>
}
