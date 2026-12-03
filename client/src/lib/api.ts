// The only file in the client that calls fetch. Every path is relative (/api/...),
// so the same code works under `npm run dev`, on Deploy Previews and on the live site.

// Thrown for every failed request. status is the HTTP status, or 0 when no usable
// answer came back: the API isn't running, the network is down, or the reply wasn't JSON.
export class ApiError extends Error {
    status: number

    constructor(status: number, message: string) {
        super(message)
        this.name = 'ApiError'
        this.status = status
    }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(init?.headers)
    if (!headers.has('Accept')) headers.set('Accept', 'application/json')

    let response: Response
    try {
        response = await fetch(path, { credentials: 'same-origin', ...init, headers })
    } catch (error) {
        // A cancelled request isn't a failure; pass it on untouched.
        if (init?.signal?.aborted) throw error
        throw new ApiError(0, `Could not reach the API (${path})`)
    }

    // 204 No Content has no body to read.
    if (response.status === 204) return undefined as T

    const body: unknown = await response.json().catch(() => undefined)

    if (!response.ok) {
        if (response.status === 401 && path.startsWith('/api/constructs')) window.dispatchEvent(new Event('aci:unauthorized'));
        if (response.status === 403 && path.startsWith('/api/constructs')) window.dispatchEvent(new Event('aci:permissions-changed'));
        throw new ApiError(response.status, errorFrom(body) ?? `${path} answered ${response.status}`)
    }
    if (body === undefined) {
        // Something other than the API answered, such as a server sending an HTML page.
        throw new ApiError(0, `${path} didn't answer with JSON. Start the app with npm run dev.`)
    }
    return body as T
}

// The API's errors look like { "error": "Construct not found" }.
function errorFrom(body: unknown): string | undefined {
    if (typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string') {
        return body.error
    }
    return undefined
}