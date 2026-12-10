import { CONSTRUCT_INPUT_FIELDS, type Construct, type ConstructInput } from "@aci/shared";
import { apiFetch } from "../../lib/api";


// GET /api/constructs: every construct, sorted by name.
export function fetchConstructs(signal?: AbortSignal): Promise<Construct[]> {
    return apiFetch<Construct[]>('/api/constructs', { signal })
}

// GET /api/constructs/:id: one construct, for the edit form.
// The id comes from the address bar, so it's encoded before it goes in the path.
export function fetchConstruct(id: string, signal?: AbortSignal): Promise<Construct> {
    return apiFetch<Construct>(`/api/constructs/${encodeURIComponent(id)}`, { signal })
}

// POST /api/constructs: saves a new construct and returns it with its _id.
// Writes need the session's CSRF token, which useAuth() holds.
export function createConstruct(input: ConstructInput, csrfToken: string): Promise<Construct> {
    return apiFetch<Construct>('/api/constructs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
        body: JSON.stringify(input),
    })
}

// PUT /api/constructs/:id: saves the edit form and returns the updated construct.
// The form leaves blank fields out, so they're sent as null, which tells the API to clear them.
export function updateConstruct(id: string, input: ConstructInput, csrfToken: string): Promise<Construct> {
    const body = Object.fromEntries(CONSTRUCT_INPUT_FIELDS.map((field) => [field, input[field] ?? null]))
    return apiFetch<Construct>(`/api/constructs/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
        body: JSON.stringify(body),
    })
}

// DELETE /api/constructs/:id: deletes a construct for good. The API answers 204, with no body.
export function deleteConstruct(id: string, csrfToken: string): Promise<void> {
    return apiFetch<void>(`/api/constructs/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrfToken },
    })
}