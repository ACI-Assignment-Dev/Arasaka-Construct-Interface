import { Link } from 'react-router'
import { AuthLayout } from '../features/auth/AuthLayout'
import styles from '../styles/NotFoundPage.module.css'

type NotFoundPageProps = {
    title?: string
}

export function NotFoundPage({ title = 'Page not found' }: NotFoundPageProps) {
    return (
        <AuthLayout>
            <section className={styles.panel}>
                <p className={styles.code}>ERROR / 404</p>
                <h1>{title}</h1>
                <Link to="/" className={styles.homeLink}>
                    Back to dashboard
                </Link>
            </section>
        </AuthLayout>
    )
}
