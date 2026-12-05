"use client"

import { useFormStatus } from "react-dom"
import { Button } from "@/components/ui/button"

type SubmitButtonProps = React.ComponentProps<typeof Button> & {
  pendingText: string
}

/** A submit button that disables itself and shows `pendingText` while its form is sending. */
export function SubmitButton({
  children,
  pendingText,
  ...props
}: SubmitButtonProps) {
  // Reads the status of the <form> this button sits in (it must be inside one).
  const { pending } = useFormStatus()

  return (
    <Button
      {...props}
      type="submit"
      disabled={pending || props.disabled}
      aria-busy={pending}
    >
      {pending ? pendingText : children}
    </Button>
  )
}
