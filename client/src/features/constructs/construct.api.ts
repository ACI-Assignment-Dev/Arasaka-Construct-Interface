import type { Construct } from "@aci/shared";
import { apiFetch } from "../../lib/api";


// GET /api/constructs: every construct, sorted by name.
export function fetchConstructs(signal?: AbortSignal): Promise<Construct[]> {
    return apiFetch<Construct[]>('/api/constructs', { signal })
}