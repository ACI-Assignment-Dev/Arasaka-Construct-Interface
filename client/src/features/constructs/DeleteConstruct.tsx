import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import type { Construct } from '@aci/shared'
import { ApiError } from '../../lib/api'
import archiveStyles from '../../styles/ConstructArchive.module.css'
import styles from '../../styles/DeleteConstruct.module.css'
import { useAuth } from '../auth/useAuth'
import { deleteConstruct } from './construct.api'

type DeleteConstructProps = {
    construct: Construct
    // Runs after the construct is deleted, so the page can load its list again.
    onDeleted: () => void
}

// The Delete record button, and the dialog that asks for confirmation first (card 25).
export function DeleteConstruct({ construct, onDeleted }: DeleteConstructProps) {
    const { state } = useAuth()
    const navigate = useNavigate()
    const dialog = useRef<HTMLDialogElement>(null)
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState(false)

    async function confirm() {
        if (state.status !== 'authenticated') return
        setBusy(true)
        setFailed(false)
        try {
            await deleteConstruct(construct._id, state.session.csrfToken)
        } catch (error) {
            // 404 means someone else deleted it first, so it's gone either way.
            if (!(error instanceof ApiError && error.status === 404)) {
                setBusy(false)
                setFailed(true)
                return
            }
        }
        // replace keeps the Back button from returning to a construct that no longer exists.
        navigate('/', { replace: true })
        onDeleted()
    }

    return (
        <>
            <button type="button" className={archiveStyles.action} onClick={() => dialog.current?.showModal()}>Delete record</button>
            {/* The portal puts the dialog in <body>, because the Actions panel styles everything inside it as a button. */}
            {createPortal(
                <dialog
                    ref={dialog}
                    className={styles.dialog}
                    role="alertdialog"
                    aria-labelledby="delete-heading"
                    aria-describedby="delete-message"
                    // Escape cancels, but not while the delete is running.
                    onCancel={(event) => {
                        if (busy) event.preventDefault()
                    }}
                    onClose={() => setFailed(false)}
                >
                    <span className={archiveStyles.eyebrow}>PURGE RECORD / {construct._id.slice(-4)}</span>
                    <h2 id="delete-heading">Delete {construct.name}?</h2>
                    <p id="delete-message">This removes the construct from the archive for good. You can't undo it.</p>
                    {failed && <p className={styles.error} role="alert">The construct couldn't be deleted. Try again in a moment.</p>}
                    <div className={styles.actions}>
                        {/* Cancel comes first, so it has the focus and an accidental Enter deletes nothing. */}
                        <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button>
                        <button type="button" className={styles.delete} disabled={busy} onClick={confirm}>
                            {busy ? 'Deleting…' : 'Delete construct'}
                        </button>
                    </div>
                </dialog>,
                document.body,
            )}
        </>
    )
}