import styles from '../styles/Spinner.module.css'

type SpinnerProps = {
    label: string
}

export function Spinner({ label }: SpinnerProps) {
    return (
        <div className={styles.spinner} role="status">
            <span className={styles.ring} aria-hidden="true"/>
            <span>{label}</span>
        </div>
    )
}