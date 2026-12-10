import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { CONSTRUCT_STATUSES, type Construct, type ConstructInput, type ConstructStatus } from '@aci/shared'
import { ApiError } from '../../lib/api'
import styles from '../../styles/ConstructForm.module.css'

type ConstructFormProps = {
    // The construct to edit (card 24). Leave it out for an empty form.
    construct?: Construct
    // The highest clearance level the user may give a construct: their own.
    maxClearance: number
    submitLabel: string
    // Where Cancel goes.
    cancelTo: string
    // Saves the input. If it throws an ApiError with field messages, each one shows next to its field.
    onSubmit: (input: ConstructInput) => Promise<void>
}

const CLEARANCE_LEVELS = [
    { level: 1, label: '1 · Analysts and up' },
    { level: 2, label: '2 · Netrunners and up' },
    { level: 3, label: '3 · Executives only' },
]

// One form for creating and editing a construct. The API checks every field,
// so the form sends what was typed and shows the API's message next to each bad field.
export function ConstructForm({ construct, maxClearance, submitLabel, cancelTo, onSubmit }: ConstructFormProps) {
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [formError, setFormError] = useState('')
    const [busy, setBusy] = useState(false)

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const form = event.currentTarget
        setBusy(true)
        setErrors({})
        setFormError('')
        try {
            checkReadable(form)
            await onSubmit(toInput(new FormData(form)))
        } catch (failure) {
            if (failure instanceof ApiError && Object.keys(failure.fields).length > 0) {
                const fields = failure.fields
                setErrors(fields)
                setFormError('Check the highlighted fields.')
                // Moves the cursor to the first field with an error.
                const firstInvalid = Array.from(form.elements).find((element) => fields[(element as HTMLInputElement).name])
                if (firstInvalid instanceof HTMLElement) firstInvalid.focus()
            } else {
                setFormError(failure instanceof ApiError && failure.status > 0 && failure.status < 500 ? failure.message : "The archive can't save right now. Try again in a moment.")
            }
        } finally {
            setBusy(false)
        }
    }

    // id and name for an input, plus the ARIA attributes that tie it to its hint and error.
    function fieldProps(name: string, hasHint = false) {
        const describedBy = [hasHint ? `${name}-hint` : '', errors[name] ? `${name}-error` : ''].filter(Boolean).join(' ')
        return { id: name, name, 'aria-invalid': errors[name] ? true : undefined, 'aria-describedby': describedBy || undefined }
    }

    return (
        <form className={styles.panel} onSubmit={submit} noValidate>
            <p className={styles.note}>Fields marked * are required.</p>
            <div className={styles.grid}>
                <Field name="name" label="Name" required error={errors.name}>
                    <input {...fieldProps('name')} required autoComplete="off" defaultValue={construct?.name}/>
                </Field>
                <Field name="alias" label="Alias" error={errors.alias}>
                    <input {...fieldProps('alias')} autoComplete="off" defaultValue={construct?.alias}/>
                </Field>
                <Field name="gender" label="Gender" required error={errors.gender}>
                    <input {...fieldProps('gender')} required autoComplete="off" defaultValue={construct?.gender}/>
                </Field>
                <Field name="birthdate" label="Birthdate" required error={errors.birthdate}>
                    <input {...fieldProps('birthdate')} type="date" required defaultValue={construct?.birthdate.slice(0, 10)}/>
                </Field>
                <Field name="affiliation" label="Affiliation" error={errors.affiliation}>
                    <input {...fieldProps('affiliation')} autoComplete="off" defaultValue={construct?.affiliation}/>
                </Field>
                <Field name="occupation" label="Occupation" error={errors.occupation}>
                    <input {...fieldProps('occupation')} autoComplete="off" defaultValue={construct?.occupation}/>
                </Field>
                <Field name="status" label="Status" error={errors.status}>
                    <select {...fieldProps('status')} defaultValue={construct?.status ?? 'active'}>
                        {CONSTRUCT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                </Field>
                <Field name="integrity" label="Integrity %" hint="A whole number from 0 to 100" error={errors.integrity}>
                    <input {...fieldProps('integrity', true)} type="number" min={0} max={100} step={1} defaultValue={construct?.integrity}/>
                </Field>
                <Field name="clearanceLevel" label="Clearance level" required error={errors.clearanceLevel}>
                    <select {...fieldProps('clearanceLevel')} required defaultValue={construct?.clearanceLevel ?? ''}>
                        <option value="">Choose a level</option>
                        {CLEARANCE_LEVELS.filter(({ level }) => level <= maxClearance).map(({ level, label }) => (
                            <option key={level} value={level}>{label}</option>
                        ))}
                    </select>
                </Field>
                <Field name="scannedAt" label="Last scan" error={errors.scannedAt}>
                    <input {...fieldProps('scannedAt')} type="date" defaultValue={construct?.scannedAt?.slice(0, 10)}/>
                </Field>
                <Field name="personality" label="Personality traits" required hint="Separate traits with commas: Calm, calculating" error={errors.personality} wide>
                    <input {...fieldProps('personality', true)} required autoComplete="off" defaultValue={construct?.personality}/>
                </Field>
                <Field name="skills" label="Skills" hint="Separate skills with commas: Breach protocol, Stealth" error={errors.skills} wide>
                    <input {...fieldProps('skills', true)} autoComplete="off" defaultValue={construct?.skills.join(', ')}/>
                </Field>
                <Field name="history" label="Bio" required error={errors.history} wide>
                    <textarea {...fieldProps('history')} required rows={6} defaultValue={construct?.history}/>
                </Field>
            </div>
            {formError && <p className={styles.formError} role="alert">{formError}</p>}
            <div className={styles.actions}>
                <button type="submit" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
                <Link to={cancelTo}>Cancel</Link>
            </div>
        </form>
    )
}

type FieldProps = {
    name: string
    label: string
    required?: boolean
    hint?: string
    error?: string
    // Spans both columns.
    wide?: boolean
    children: ReactNode
}

// A label, its input (the children), an optional hint and the field's error message.
function Field({ name, label, required, hint, error, wide, children }: FieldProps) {
    return (
        <div className={wide ? `${styles.field} ${styles.wide}` : styles.field}>
            <label htmlFor={name}>{label}{required && <span aria-hidden="true"> *</span>}</label>
            {children}
            {hint && <small id={`${name}-hint`}>{hint}</small>}
            {error && <small id={`${name}-error`} className={styles.error}>{error}</small>}
        </div>
    )
}

// Stops a save when a box holds something the browser can't read, like 8-5 in Integrity or a date
// with no year. The browser reports those as blank, so an edit would erase the saved value.
// Throws the same kind of error as the API's 400, so submit() shows it next to the field.
function checkReadable(form: HTMLFormElement) {
    const fields: Record<string, string> = {}
    for (const element of Array.from(form.elements)) {
        if (element instanceof HTMLInputElement && element.validity.badInput) {
            fields[element.name] = element.type === 'date' ? 'Enter the whole date' : 'Enter a number'
        }
    }
    if (Object.keys(fields).length > 0) throw new ApiError(400, 'Check the highlighted fields.', fields)
}

// Turns the form's text into the JSON the API takes: blank fields are left out,
// numbers become numbers, and comma-separated skills become a list.
function toInput(data: FormData): ConstructInput {
    const text = (name: string) => String(data.get(name) ?? '').trim()
    const optional = (value: string) => value || undefined
    const number = (name: string) => (text(name) === '' ? undefined : Number(text(name)))
    return {
        name: optional(text('name')),
        alias: optional(text('alias')),
        gender: optional(text('gender')),
        birthdate: optional(text('birthdate')),
        affiliation: optional(text('affiliation')),
        occupation: optional(text('occupation')),
        // Traits stay one line of text (the schema's personality field), tidied like skills.
        personality: optional(splitList(text('personality')).join(', ')),
        history: optional(text('history')),
        skills: splitList(text('skills')),
        // Both lists only offer valid values.
        status: optional(text('status')) as ConstructStatus | undefined,
        integrity: number('integrity'),
        clearanceLevel: number('clearanceLevel') as Construct['clearanceLevel'] | undefined,
        scannedAt: optional(text('scannedAt')),
    }
}

// 'Breach protocol, Stealth,  Cyberdeck repair,' → ['Breach protocol', 'Stealth', 'Cyberdeck repair']
// Repeats are dropped, so the profile never lists a skill twice.
function splitList(text: string) {
    return [...new Set(text.split(',').map((item) => item.trim()).filter(Boolean))]
}