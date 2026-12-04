import type { Metadata } from "next"
import { SignInForm } from "./sign-in-form"

export const metadata: Metadata = {
  title: "Admin sign-in · CheckAm NG",
  robots: { index: false, follow: false },
}

export default async function AdminSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string; error?: string }>
}) {
  const { denied, error } = await searchParams

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-6 px-5">
      <div className="flex flex-col gap-2">
        <p className="font-heading text-display-sm">
          CheckAm <span className="text-brand">NG</span>{" "}
          <span className="text-label-sm text-muted-foreground">Admin</span>
        </p>
        <h1 className="font-heading text-display-lg">Sign in</h1>
      </div>

      {denied && (
        <p className="rounded-xl bg-unmatched-soft p-4 text-body-sm text-foreground">
          This account isn&apos;t an admin. Sign in with an admin email.
        </p>
      )}

      {error === "link" && (
        <p className="rounded-xl bg-unmatched-soft p-4 text-body-sm text-foreground">
          That link didn&apos;t work. It may have been used already, or opened
          in a different browser. Ask for a new one below.
        </p>
      )}

      <SignInForm />
    </main>
  )
}
