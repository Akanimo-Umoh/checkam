import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertForm } from "@/components/admin/alert-form"
import { StatusBadge } from "@/components/admin/status-badge"
import { buttonVariants } from "@/components/ui/button"
import { rowToRaw, type AlertDbRow } from "@/lib/alerts/form"
import { formatDateTime } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"
import { setAlertStatus } from "../actions"
import { SubmitButton } from "@/components/admin/submit-button"

export default async function AlertPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{
    saved?: string
    confirm?: string
    ai?: string
    exists?: string
  }>
}) {
  const { id } = await params
  const { saved, confirm, ai, exists } = await searchParams

  const supabase = await createClient()
  const { data: alert } = await supabase
    .from("alerts")
    .select(
      "id, status, kind, alert_no, title, summary, product_names, nafdac_nos, unaffected_nafdac_nos, batch_numbers, manufacturer, source_url, issued_on, published_at, ai_drafted"
    )
    .eq("id", id)
    .maybeSingle()

  if (!alert) notFound()

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href="/admin/alerts" className="text-label-sm text-brand">
        ← Official alerts
      </Link>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={alert.status} />
          {alert.ai_drafted && (
            <span className="text-meta text-muted-foreground">AI draft</span>
          )}
          {alert.published_at && (
            <span className="text-meta text-muted-foreground">
              Published {formatDateTime(alert.published_at)}
            </span>
          )}
        </div>
        <h1 className="font-heading text-display-lg">{alert.title}</h1>
        <a
          href={alert.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${buttonVariants({ variant: "outline", size: "sm" })} self-start`}
        >
          Open NAFDAC&apos;s notice
        </a>
      </div>

      {ai && (
        <p className="rounded-xl bg-unverified-soft p-4 text-body-sm text-foreground">
          The AI drafted this from the notice. Open the notice and check every
          field, especially product names, batch numbers and the date, before
          you publish.
        </p>
      )}
      {exists && (
        <p className="rounded-xl bg-unverified-soft p-4 text-body-sm text-foreground">
          This notice is already here, so nothing new was drafted.
        </p>
      )}
      {saved && <p className="text-body-sm text-matched">Saved as a draft.</p>}

      {/* Status: publish / withdraw / back to draft */}
      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
        {alert.status === "draft" && (
          <form
            action={setAlertStatus.bind(null, alert.id, "published")}
            className="flex flex-col gap-3"
          >
            <label className="flex items-start gap-3 text-body-sm">
              <input
                type="checkbox"
                name="confirm"
                required
                className="mt-1 size-4 accent-primary"
              />
              I checked every field against NAFDAC&apos;s notice.
            </label>
            {confirm && (
              <p className="text-meta text-destructive">
                Tick the box to confirm before publishing.
              </p>
            )}
            <SubmitButton pendingText="Publishing…" className="self-start">
              Publish to users
            </SubmitButton>
          </form>
        )}
        {alert.status === "published" && (
          <form
            action={setAlertStatus.bind(null, alert.id, "withdrawn")}
            className="flex flex-col gap-3"
          >
            <p className="text-body-sm text-ink-2">
              Live: users checking these products see this alert. Withdraw it if
              NAFDAC lifts it or it was wrong. It&apos;s kept, not deleted.
            </p>
            <SubmitButton
              pendingText="Withdrawing…"
              variant="outline"
              className="self-start"
            >
              Withdraw alert
            </SubmitButton>
          </form>
        )}
        {alert.status === "withdrawn" && (
          <form
            action={setAlertStatus.bind(null, alert.id, "draft")}
            className="flex flex-col gap-3"
          >
            <p className="text-body-sm text-ink-2">
              Withdrawn: users no longer see it.
            </p>
            <SubmitButton
              pendingText="Moving…"
              variant="outline"
              className="self-start"
            >
              Move back to draft
            </SubmitButton>
          </form>
        )}
      </section>

      <AlertForm
        id={alert.id}
        initial={rowToRaw(alert as AlertDbRow)}
        live={alert.status === "published"}
      />
    </div>
  )
}
