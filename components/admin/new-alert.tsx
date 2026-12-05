"use client"

import { useActionState, useState } from "react"
import {
  draftFromLink,
  type DraftState,
} from "@/app/admin/(protected)/alerts/actions"
import { Button } from "@/components/ui/button"
import { emptyRaw, isNafdacUrl } from "@/lib/alerts/form"
import { AlertForm } from "./alert-form"

const fieldClass =
  "h-13 w-full rounded-md border-[1.5px] border-input bg-card px-4 text-body text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none"

export function NewAlert() {
  const [draft, draftAction, drafting] = useActionState<DraftState, FormData>(
    draftFromLink,
    null
  )
  const [manual, setManual] = useState(false)
  const [linkError, setLinkError] = useState<string | null>(null)

  function handleDraftSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    const url = String(
      new FormData(event.currentTarget).get("url") ?? ""
    ).trim()
    if (!isNafdacUrl(url)) {
      event.preventDefault()
      setLinkError("Paste a link from nafdac.gov.ng (https).")
    } else {
      setLinkError(null)
    }
  }

  const showForm = manual || Boolean(draft?.raw)

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-title">Draft from a NAFDAC link</h2>
          <p className="text-body-sm text-muted-foreground">
            Paste the notice&apos;s link. The AI fills in the form as a draft.
            You check every field before publishing.
          </p>
        </div>
        <form
          action={draftAction}
          onSubmit={handleDraftSubmit}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <label htmlFor="url" className="sr-only">
            Link to NAFDAC&apos;s notice
          </label>
          <input
            id="url"
            name="url"
            type="url"
            placeholder="https://nafdac.gov.ng/public-alert-no-…"
            className={fieldClass}
          />
          <Button type="submit" disabled={drafting} className="sm:w-48">
            {drafting ? "Reading the notice…" : "Draft it"}
          </Button>
        </form>
        {(linkError ?? draft?.error) && (
          <p className="text-body-sm text-destructive">
            {linkError ?? draft?.error}
          </p>
        )}
        {draft?.raw && draft.errors && (
          <p className="text-body-sm text-ink-2">
            The AI couldn&apos;t fill every field. Finish the ones marked in red
            below, then save.
          </p>
        )}
      </section>

      {!showForm && (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => setManual(true)}
        >
          Fill in myself
        </Button>
      )}

      {showForm && (
        <AlertForm
          key={draft?.raw ? "ai" : "manual"}
          initial={draft?.raw ?? emptyRaw()}
          initialErrors={draft?.errors}
          aiDrafted={Boolean(draft?.raw)}
        />
      )}
    </div>
  )
}
