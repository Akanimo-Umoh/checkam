import Link from "next/link"
import { StatusBadge } from "@/components/admin/status-badge"
import { buttonVariants } from "@/components/ui/button"
import { ALERT_KIND_LABELS } from "@/lib/alerts/form"
import type { AlertKind } from "@/lib/alerts/types"
import { formatDate } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"

/** The columns the list shows. */
interface AlertListRow {
  id: string
  status: "draft" | "published" | "withdrawn"
  kind: AlertKind
  title: string
  issued_on: string
  product_names: string[]
  ai_drafted: boolean
}

export default async function AlertsPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("alerts")
    .select("id, status, kind, title, issued_on, product_names, ai_drafted")
    .order("updated_at", { ascending: false })

  const alerts = (data ?? []) as AlertListRow[]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-display-lg">Official alerts</h1>
        <Link href="/admin/alerts/new" className={buttonVariants()}>
          New alert
        </Link>
      </div>

      {error && (
        <p className="text-body-sm text-destructive">
          Couldn&apos;t load alerts: {error.message}
        </p>
      )}

      {!error && alerts.length === 0 && (
        <p className="rounded-2xl border border-border bg-card p-6 text-body-sm text-muted-foreground">
          No alerts yet. Add one from a NAFDAC notice.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {alerts.map((a) => (
          <li key={a.id}>
            <Link
              href={`/admin/alerts/${a.id}`}
              className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 hover:border-input"
            >
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={a.status} />
                <span className="text-meta text-muted-foreground">
                  {ALERT_KIND_LABELS[a.kind]} · {formatDate(a.issued_on)}
                  {formatDate(a.issued_on)}
                  {a.ai_drafted ? " · AI draft" : ""}
                </span>
              </div>
              <span className="text-title">{a.title}</span>
              {a.product_names.length > 0 && (
                <span className="text-body-sm text-muted-foreground">
                  {a.product_names.join(", ")}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
