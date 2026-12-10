import { Link, useParams } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage'
import { AuthLayout } from '../features/auth/AuthLayout'
import { useAuth } from '../features/auth/useAuth'
import { hasPermission } from '@aci/shared'
import { Spinner } from '../components/Spinner'
import { ConstructDetails } from '../features/constructs/ConstructDetails'
import { ConstructList } from '../features/constructs/ConstructList'
import { DeleteConstruct } from '../features/constructs/DeleteConstruct'
import styles from '../styles/ConstructArchive.module.css'
import { useConstructs } from '../features/constructs/useConstructs'
import { ApiError } from '../lib/api'
import { NotFoundPage } from './NotFoundPage'

export function DashboardPage() {
    const { state } = useAuth()
    const role = state.status === 'authenticated' ? state.session.user.role : 'analyst'
    const { id } = useParams()
    const archive = useConstructs()
    const constructs = archive.status === 'ready' ? archive.constructs : []
    // /constructs/:id selects that construct; / opens on the first one.
    const selected = id ? constructs.find((construct) => construct._id === id) : constructs[0]

    if (archive.status === 'ready' && id && !selected) {
        return <NotFoundPage title="Construct not found"/>
    }

    return (
        <AuthLayout eyebrow="DATABASE / CONSTRUCTS" title="Construct Archive">
            {archive.status === 'loading' && <Spinner label="Loading constructs…"/>}
            {archive.status === 'error' && (
                <ErrorMessage
                    code={errorCode(archive.error)}
                    title="Archive offline"
                    message="The construct archive can't be reached right now. Try again in a moment."
                    onRetry={archive.retry}
                />
            )}
            {archive.status === 'ready' && (
                <div className={styles.workspace}>
                    <ConstructList constructs={constructs} selectedId={selected?._id}/>
                    {selected && <ConstructDetails construct={selected}/>}
                    {hasPermission(role, 'construct:create') && <aside className={styles.controls} aria-labelledby="control-heading">
                        <div className={styles.panelHeading}>
                            <span className={styles.eyebrow}>ACCESS PANEL</span>
                            <h2 id="control-heading">Actions</h2>
                        </div>
                        <div className={styles.controlBody}>
                            <Link to="/constructs/new" className={styles.action}>Create record</Link>
                            {selected && hasPermission(role, 'construct:update') && (
                                <Link to={`/constructs/${selected._id}/edit`} className={styles.action}>Edit record</Link>
                            )}
                            {selected && hasPermission(role, 'construct:delete') && (
                                <DeleteConstruct key={selected._id} construct={selected} onDeleted={archive.retry}/>
                            )}
                        </div>
                    </aside>}
                </div>
            )}
        </AuthLayout>
    )
}

// ERROR / 503 when the API answered (503 means the database is down), and
// ERROR / NO SIGNAL when the API couldn't be reached at all.
function errorCode(error: Error) {
    return error instanceof ApiError && error.status > 0 ? `ERROR / ${error.status}` : 'ERROR / NO SIGNAL'
}