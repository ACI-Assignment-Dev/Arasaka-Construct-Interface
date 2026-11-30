import { useEffect, useState } from 'react'
import type { Construct } from '@aci/shared'
import { fetchConstructs } from './construct.api'


type ConstructsState =
    | { status: 'loading' }
    | { status: 'error'; error: Error }
    | { status: 'ready'; constructs: Construct[] }

// Loads the construct list once when the component mounts. retry() loads it again.
export function useConstructs() {
    const [state, setState] = useState<ConstructsState>({ status: 'loading' })
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        // Cancels the request if the component unmounts first. React's StrictMode
        // runs this effect twice in development, so the first request is always cancelled.
        const controller = new AbortController()

        fetchConstructs(controller.signal)
            .then((constructs) => {
                if (controller.signal.aborted) return
                setState({ status: 'ready', constructs: sortByName(constructs) })
            })
            .catch((error: unknown) => {
                if (controller.signal.aborted) return
                console.error('Loading constructs failed:', error)
                setState({ status: 'error', error: error instanceof Error ? error : new Error(String(error)) })
            })

        return () => controller.abort()
    }, [attempt])

    function retry() {
        setState({ status: 'loading' })
        setAttempt((count) => count + 1)
    }

    return { ...state, retry }
}

// The API sorts by character code, which puts lowercase names after Z. localeCompare
// sorts the way people read, and the dashboard opens on the first construct in this order.
function sortByName(constructs: Construct[]) {
    return [...constructs].sort((a, b) => a.name.localeCompare(b.name))
}