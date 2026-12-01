import type { ReactNode } from 'react'
import { Link } from 'react-router'
import arasakaLogo from '../../assets/assets/arasaka_logo.png'
import styles from '../../styles/AppLayout.module.css'

type AppLayoutProps = {
    // The page heading. Leave it out when the page draws on its own. ex. the 404 page.
    title?: string
    // Small line above the title , such as "DATABASE / CONSTRUCTS".
    eyebrow?: string
    headerContent?: ReactNode
    children: ReactNode
}

export function AppLayout({ title, eyebrow, children, headerContent }: AppLayoutProps) {
    return (
        <div className={styles.shell}>
            <header className={styles.header}>
                <Link to="/" className={styles.brand} aria-label="Arasaka Construct Interface home">
                    <span className={styles.logoCrop}>
                        <img src={arasakaLogo} alt=""/>
                    </span>
                    <span className={styles.brandSubtitle}>CONSTRUCT INTERFACE</span>
                </Link>
                {headerContent}
            </header>
            <main className={styles.main}>
                {title && (
                    <div className={styles.intro}>
                        {eyebrow && <p>{eyebrow}</p>}
                        <h1>{title}</h1>
                    </div>
                )}
                {children}
            </main>
        </div>
    )
}
