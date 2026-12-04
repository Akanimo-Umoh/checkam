"use client"

import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { sendLink, type SendState } from "./actions"

const fieldClass =
  "h-13 w-full rounded-md border-[1.5px] border-input bg-card px-4 text-body text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none"

export function SignInForm() {
  const [state, action, sending] = useActionState<SendState, FormData>(
    sendLink,
    null
  )

  if (state?.sent) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl bg-muted p-5">
        <p className="text-title">Check your email</p>
        <p className="text-body-sm text-ink-2">
          If <strong>{state.email}</strong> is an admin, a sign-in link is on
          its way. Open it <strong>in this same browser</strong>. It can take a
          minute, and the link works once.
        </p>
      </div>
    )
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-label-sm">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state?.email ?? ""}
          className={fieldClass}
        />
        {state?.error && (
          <p className="text-meta text-destructive">{state.error}</p>
        )}
      </div>
      <Button type="submit" disabled={sending}>
        {sending ? "Sending…" : "Email me a sign-in link"}
      </Button>
    </form>
  )
}
