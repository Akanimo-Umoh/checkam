"use client"

import { useActionState, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  sendCode,
  verifyCode,
  type SendState,
  type VerifyState,
} from "./actions"

const fieldClass =
  "h-13 w-full rounded-md border-[1.5px] border-input bg-card px-4 text-body text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none"

export function SignInForm() {
  // Changing the key throws away both steps' state: "Use a different email".
  const [attempt, setAttempt] = useState(0)
  return <Steps key={attempt} onRestart={() => setAttempt((n) => n + 1)} />
}

function Steps({ onRestart }: { onRestart: () => void }) {
  const [sent, sendAction, sending] = useActionState<SendState, FormData>(
    sendCode,
    null
  )
  const [verified, verifyAction, verifying] = useActionState<
    VerifyState,
    FormData
  >(verifyCode, null)

  const [emailError, setEmailError] = useState<string | null>(null)

  function handleEmailSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    const email = String(
      new FormData(event.currentTarget).get("email") ?? ""
    ).trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      event.preventDefault()
      setEmailError("Type a valid email address.")
    } else {
      setEmailError(null)
    }
  }

  // Step 1: the email.
  if (!sent?.sent) {
    return (
      <form
        action={sendAction}
        onSubmit={handleEmailSubmit}
        className="flex flex-col gap-4"
        noValidate
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="text-label-sm">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={sent?.email ?? ""}
            className={fieldClass}
          />
          {(emailError ?? sent?.error) && (
            <p className="text-meta text-destructive">
              {emailError ?? sent?.error}
            </p>
          )}
        </div>
        <Button type="submit" disabled={sending}>
          {sending ? "Sending…" : "Send me a code"}
        </Button>
      </form>
    )
  }

  // Step 2: the code from the email.
  return (
    <div className="flex flex-col gap-4">
      <form action={verifyAction} className="flex flex-col gap-4" noValidate>
        <p className="text-body-sm text-ink-2">
          If <strong>{sent.email}</strong> is an admin, a code is on its way. It
          can take a minute. Check spam if it doesn&apos;t arrive.
        </p>
        <input type="hidden" name="email" value={sent.email} />
        <div className="flex flex-col gap-2">
          <label htmlFor="code" className="text-label-sm">
            Code from the email
          </label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            className={`${fieldClass} tracking-[0.3em]`}
          />
          {verified?.error && (
            <p className="text-meta text-destructive">{verified.error}</p>
          )}
        </div>
        <Button type="submit" disabled={verifying}>
          {verifying ? "Checking…" : "Sign in"}
        </Button>
      </form>
      <Button type="button" variant="ghost" onClick={onRestart}>
        Use a different email
      </Button>
    </div>
  )
}
