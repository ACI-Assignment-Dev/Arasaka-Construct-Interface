import styles from '../styles/ErrorMessage.module.css'

type ErrorMessageProps = {
    title: string
    message: string
    // Small code line above the title, such as "ERROR / 503".
    code?: string
    // Shows a "Try again" button when given.
    onRetry?: () => void
}

// A friendly error panel. Pages decide the wording; never pass raw error text or a stack trace.
export function ErrorMessage({ title, message, code, onRetry }: ErrorMessageProps) {
    return (
        <section className={styles.panel} role="alert">
            {code && <p className={styles.code}>{code}</p>}
            <h2>{title}</h2>
            <p>{message}</p>
            {onRetry && (
                <button type="button" className={styles.retry} onClick={onRetry}>
                    Try again
                </button>
            )}
        </section>
    )
}