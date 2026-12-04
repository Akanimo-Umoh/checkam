import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { requireAdmin } from "@/lib/auth/admin"
import { signOut } from "../actions"

export const metadata: Metadata = {
  title: "Admin · CheckAm NG",
  robots: { index: false, follow: false },
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { email } = await requireAdmin()

  return (
    <div className="min-h-svh">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-5">
          <Link href="/admin" className="font-heading text-display-sm">
            CheckAm <span className="text-brand">NG</span>{" "}
            <span className="text-label-sm text-muted-foreground">Admin</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-meta text-muted-foreground sm:inline">
              {email}
            </span>
            <form action={signOut}>
              <Button type="submit" variant="ghost" size="sm">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">{children}</main>
    </div>
  )
}
