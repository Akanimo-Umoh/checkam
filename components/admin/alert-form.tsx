"use client"

import { useActionState, useState } from "react"
import {
  saveAlert,
  type SaveState,
} from "@/app/admin/(protected)/alerts/actions"
import { Button } from "@/components/ui/button"
import {
  ALERT_FIELDS,
  ALERT_KIND_LABELS,
  ALERT_KINDS,
  parseAlertForm,
  type AlertErrors,
  type AlertRaw,
} from "@/lib/alerts/form"

const fieldClass =
  "w-full rounded-md border-[1.5px] border-input bg-card px-4 py-3 text-body text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none aria-invalid:border-destructive"

interface AlertFormProps {
  id?: string
  initial: AlertRaw
  initialErrors?: AlertErrors // e.g. fields the AI couldn't fill
  aiDrafted?: boolean // this new alert started as an AI draft
  live?: boolean // already published: saving changes what users see
}

export function AlertForm({
  id,
  initial,
  initialErrors,
  aiDrafted = false,
  live = false,
}: AlertFormProps) {
  const [state, action, saving] = useActionState<SaveState, FormData>(
    saveAlert,
    null
  )
  const v = state?.raw ?? initial
  const [clientErrors, setClientErrors] = useState<AlertErrors | null>(null)
  const e =
    clientErrors ?? state?.errors ?? (state ? {} : (initialErrors ?? {}))

  /** Same rules as the server (parseAlertForm), checked before anything is sent. */
  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget)
    const raw = Object.fromEntries(
      ALERT_FIELDS.map((f) => [f, String(data.get(f) ?? "")])
    ) as AlertRaw
    const parsed = parseAlertForm(raw)
    if (!parsed.ok) {
      event.preventDefault()
      setClientErrors(parsed.errors)
      const first = ALERT_FIELDS.find((f) => parsed.errors[f])
      if (first) document.getElementById(first)?.focus()
    } else {
      setClientErrors(null)
    }
  }

  return (
    <form
      action={action}
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5"
    >
      {id && <input type="hidden" name="id" value={id} />}
      {aiDrafted && <input type="hidden" name="aiDrafted" value="1" />}

      {live && (
        <p className="rounded-xl bg-alert-soft p-4 text-body-sm text-foreground">
          This alert is live. Changes show to users as soon as you save.
        </p>
      )}

      <Field label="Kind" htmlFor="kind" error={e.kind}>
        <select
          id="kind"
          name="kind"
          defaultValue={v.kind}
          className={`${fieldClass} h-13 py-0`}
        >
          {ALERT_KINDS.map((k) => (
            <option key={k} value={k}>
              {ALERT_KIND_LABELS[k]}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Alert number (as printed)"
        htmlFor="alertNo"
        hint="e.g. Public Alert No. 041/2026"
      >
        <input
          id="alertNo"
          name="alertNo"
          defaultValue={v.alertNo}
          className={fieldClass}
        />
      </Field>

      <Field label="Title (as on the notice)" htmlFor="title" error={e.title}>
        <input
          id="title"
          name="title"
          defaultValue={v.title}
          aria-invalid={e.title ? true : undefined}
          className={fieldClass}
        />
      </Field>

      <Field
        label="Summary"
        htmlFor="summary"
        error={e.summary}
        hint="One or two plain sentences users will read."
      >
        <textarea
          id="summary"
          name="summary"
          rows={3}
          defaultValue={v.summary}
          aria-invalid={e.summary ? true : undefined}
          className={fieldClass}
        />
      </Field>

      <Field
        label="Product names"
        htmlFor="productNames"
        error={e.productNames}
        hint="One per line, as on the notice."
      >
        <textarea
          id="productNames"
          name="productNames"
          rows={3}
          defaultValue={v.productNames}
          aria-invalid={e.productNames ? true : undefined}
          className={fieldClass}
        />
      </Field>

      <Field
        label="NAFDAC numbers"
        htmlFor="nafdacNos"
        hint="Only the product(s) the alert is about. Leave empty if the notice gives none."
      >
        <textarea
          id="nafdacNos"
          name="nafdacNos"
          rows={2}
          defaultValue={v.nafdacNos}
          className={fieldClass}
        />
      </Field>

      <Field
        label="Registered look-alikes NOT affected"
        htmlFor="unaffectedNafdacNos"
        hint="NAFDAC numbers the notice says are registered and fine (e.g. a similar name). People checking these won't get this alert."
      >
        <textarea
          id="unaffectedNafdacNos"
          name="unaffectedNafdacNos"
          rows={2}
          defaultValue={v.unaffectedNafdacNos}
          className={fieldClass}
        />
      </Field>

      <Field
        label="Batch numbers"
        htmlFor="batchNumbers"
        hint="One per line. Leave EMPTY if every batch is affected."
      >
        <textarea
          id="batchNumbers"
          name="batchNumbers"
          rows={3}
          defaultValue={v.batchNumbers}
          className={fieldClass}
        />
      </Field>

      <Field label="Manufacturer" htmlFor="manufacturer">
        <input
          id="manufacturer"
          name="manufacturer"
          defaultValue={v.manufacturer}
          className={fieldClass}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
        <Field
          label="Link to NAFDAC's notice"
          htmlFor="sourceUrl"
          error={e.sourceUrl}
        >
          <input
            id="sourceUrl"
            name="sourceUrl"
            type="url"
            defaultValue={v.sourceUrl}
            aria-invalid={e.sourceUrl ? true : undefined}
            className={fieldClass}
          />
        </Field>
        <Field label="Date on the notice" htmlFor="issuedOn" error={e.issuedOn}>
          <input
            id="issuedOn"
            name="issuedOn"
            type="date"
            defaultValue={v.issuedOn}
            aria-invalid={e.issuedOn ? true : undefined}
            className={fieldClass}
          />
        </Field>
      </div>

      {state?.formError && (
        <p className="text-body-sm text-destructive">{state.formError}</p>
      )}
      {state?.saved && <p className="text-body-sm text-matched">Saved.</p>}

      <Button type="submit" disabled={saving} className="self-start">
        {saving ? "Saving…" : id ? "Save changes" : "Save as draft"}
      </Button>
    </form>
  )
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-label-sm">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-meta text-destructive">{error}</p>
      ) : (
        hint && <p className="text-meta text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}
