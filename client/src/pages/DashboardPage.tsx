import { useParams } from 'react-router'
import { AppLayout } from '../components/layout/AppLayout'
import { ConstructDetails } from '../features/constructs/ConstructDetails'
import { ConstructList } from '../features/constructs/ConstructList'
import styles from '../styles/ConstructArchive.module.css'
import { useConstructs } from '../features/constructs/useConstructs'
import { NotFoundPage } from './NotFoundPage'

export function DashboardPage() {
    const { id } = useParams()
    const archive = useConstructs()
    const constructs = archive.status === 'ready' ? archive.constructs : []
    // /constructs/:id selects that construct; / opens on the first one.
    const selected = id ? constructs.find((construct) => construct._id === id) : constructs[0]

    if (archive.status === 'ready' && id && !selected) {
        return <NotFoundPage title="Construct not found"/>
    }

    return (
        <AppLayout eyebrow="DATABASE / CONSTRUCTS" title="Construct Archive">
            {archive.status === 'loading' && <p>Loading constructs…</p>}
            {archive.status === 'error' && <p>The construct archive couldn't be loaded.</p>}
            {archive.status === 'ready' && (
                <div className={styles.workspace}>
                    <ConstructList constructs={constructs} selectedId={selected?._id}/>
                    {selected && <ConstructDetails construct={selected}/>}
                    <aside className={styles.controls} aria-labelledby="control-heading">
                        <div className={styles.panelHeading}>
                            <span className={styles.eyebrow}>ACCESS PANEL</span>
                            <h2 id="control-heading">Actions</h2>
                        </div>
                        <div className={styles.controlBody}>
                            <button type="button" disabled>
                                Edit record
                            </button>
                            <button type="button" disabled>
                                Delete record
                            </button>
                        </div>
                    </aside>
                </div>
            )}
        </AppLayout>
    )
}