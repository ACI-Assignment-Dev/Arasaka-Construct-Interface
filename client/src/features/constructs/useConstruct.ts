import { useEffect, useState } from 'react'
import type { Construct } from '@aci/shared'
import { fetchConstruct } from './construct.api'

type ConstructState =
    | { status: 'loading' }
    | { status: 'error'; error: Error }
    | { status: 'ready'; construct: Construct }

// Loads one construct by id when the component mounts (card 24). retry() loads it again.
// Works like useConstructs, which loads the whole list.
export function useConstruct(id: string) {
    const [state, setState] = useState<ConstructState>({ status: 'loading' })
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        const controller = new AbortController()

        fetchConstruct(id, controller.signal)
            .then((construct) => {
                if (controller.signal.aborted) return
                setState({ status: 'ready', construct })
            })
            .catch((error: unknown) => {
                if (controller.signal.aborted) return
                console.error('Loading the construct failed:', error)
                setState({ status: 'error', error: error instanceof Error ? error : new Error(String(error)) })
            })

        return () => controller.abort()
    }, [id, attempt])

    function retry() {
        setState({ status: 'loading' })
        setAttempt((count) => count + 1)
    }

    return { ...state, retry }
}