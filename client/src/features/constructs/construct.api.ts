import type { Construct, ConstructInput } from "@aci/shared";
import { apiFetch } from "../../lib/api";


// GET /api/constructs: every construct, sorted by name.
export function fetchConstructs(signal?: AbortSignal): Promise<Construct[]> {
    return apiFetch<Construct[]>('/api/constructs', { signal })
}

// POST /api/constructs: saves a new construct and returns it with its _id (card 23).
// Writes need the session's CSRF token, which useAuth() holds.
export function createConstruct(input: ConstructInput, csrfToken: string): Promise<Construct> {
    return apiFetch<Construct>('/api/constructs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
        body: JSON.stringify(input),
    })
}