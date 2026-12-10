import { useNavigate, useParams } from 'react-router'
import { clearanceFor, hasPermission, type ConstructInput } from '@aci/shared'
import { ErrorMessage } from '../components/ErrorMessage'
import { Spinner } from '../components/Spinner'
import { AuthLayout } from '../features/auth/AuthLayout'
import { useAuth } from '../features/auth/useAuth'
import { ConstructForm } from '../features/constructs/ConstructForm'
import { updateConstruct } from '../features/constructs/construct.api'
import { useConstruct } from '../features/constructs/useConstruct'
import { ApiError } from '../lib/api'
import { NotFoundPage } from './NotFoundPage'

// /constructs/:id/edit: card 23's form, filled with the construct's current values.
// After saving, it goes back to the construct's profile, which shows the change.
export function EditConstructPage() {
    const { state } = useAuth()
    const navigate = useNavigate()
    const { id = '' } = useParams()
    const record = useConstruct(id)
    if (state.status !== 'authenticated') return null
    const { user, csrfToken } = state.session

    if (!hasPermission(user.role, 'construct:update')) {
        return (
            <AuthLayout eyebrow="DATABASE / CONSTRUCTS / EDIT" title="Edit construct">
                <ErrorMessage code="ERROR / 403" title="Access denied" message="Only netrunners and executives can edit constructs."/>
            </AuthLayout>
        )
    }

    // 400 (not a MongoDB id) and 404 (unknown, or above your clearance) both mean there's nothing to edit.
    if (record.status === 'error' && record.error instanceof ApiError && [400, 404].includes(record.error.status)) {
        return <NotFoundPage title="Construct not found"/>
    }

    async function save(input: ConstructInput) {
        await updateConstruct(id, input, csrfToken)
        navigate(`/constructs/${id}`)
    }

    return (
        <AuthLayout eyebrow="DATABASE / CONSTRUCTS / EDIT" title={record.status === 'ready' ? `Edit ${record.construct.name}` : 'Edit construct'}>
            {record.status === 'loading' && <Spinner label="Loading construct…"/>}
            {record.status === 'error' && (
                <ErrorMessage title="Archive offline" message="This construct can't be loaded right now. Try again in a moment." onRetry={record.retry}/>
            )}
            {record.status === 'ready' && (
                <ConstructForm
                    construct={record.construct}
                    maxClearance={clearanceFor(user.role)}
                    submitLabel="Save changes"
                    cancelTo={`/constructs/${id}`}
                    onSubmit={save}
                />
            )}
        </AuthLayout>
    )
}