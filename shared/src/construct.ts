export const CONSTRUCT_STATUSES = ['active', 'dormant', 'corrupted', 'quarantined'] as const

export type ConstructStatus = (typeof CONSTRUCT_STATUSES)[number]

export type Construct = {
    _id: string
    slug?: string
    name: string
    alias?: string
    gender: string
    birthdate: string
    affiliation?: string
    occupation?: string
    personality: string
    history: string
    skills: string[]
    status: ConstructStatus
    integrity?: number
    clearanceLevel: 1 | 2 | 3
    scannedAt?: string
    createdBy?: string
    createdAt?: string
    updatedAt?: string
}

export const CONSTRUCT_INPUT_FIELDS = [
    'name', 'alias', 'gender', 'birthdate', 'affiliation', 'occupation', 'personality', 'history', 'skills', 'status', 'integrity', 'clearanceLevel', 'scannedAt',
] as const

export type ConstructInput = {
    [Field in (typeof CONSTRUCT_INPUT_FIELDS)[number]]?: Construct[Field] | null
}