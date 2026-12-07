import { useNavigate } from 'react-router'
import { clearanceFor, hasPermission, type ConstructInput } from '@aci/shared'
import { ErrorMessage } from '../components/ErrorMessage'
import { AuthLayout } from '../features/auth/AuthLayout'
import { useAuth } from '../features/auth/useAuth'
import { ConstructForm } from '../features/constructs/ConstructForm'
import { createConstruct } from '../features/constructs/construct.api'

// /constructs/new: the create form. After saving, it opens the new construct.
export function NewConstructPage() {
    const { state } = useAuth()
    const navigate = useNavigate()
    if (state.status !== 'authenticated') return null
    const { user, csrfToken } = state.session

    async function save(input: ConstructInput) {
        const construct = await createConstruct(input, csrfToken)
        navigate(`/constructs/${construct._id}`)
    }

    return (
        <AuthLayout eyebrow="DATABASE / CONSTRUCTS / NEW" title="New construct">
            {hasPermission(user.role, 'construct:create') ? (
                <ConstructForm maxClearance={clearanceFor(user.role)} submitLabel="Create construct" cancelTo="/" onSubmit={save}/>
            ) : (
                <ErrorMessage code="ERROR / 403" title="Access denied" message="Only netrunners and executives can add constructs."/>
            )}
        </AuthLayout>
    )
}