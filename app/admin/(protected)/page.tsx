import { createClient } from "@/lib/supabase/server"

export default async function AdminHome() {
  const supabase = await createClient()

  // Drafts are only visible to admins, so this number also proves the admin rules work.
  const [published, drafts] = await Promise.all([
    supabase
      .from("alerts")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("alerts")
      .select("id", { count: "exact", head: true })
      .eq("status", "draft"),
  ])

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-display-lg">Admin</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-5">
          <span className="text-overline text-muted-foreground uppercase">
            Published alerts
          </span>
          <span className="font-heading text-display-lg">
            {published.count ?? "–"}
          </span>
        </div>
        <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-5">
          <span className="text-overline text-muted-foreground uppercase">
            Drafts waiting
          </span>
          <span className="font-heading text-display-lg">
            {drafts.count ?? "–"}
          </span>
        </div>
      </div>
      <p className="text-body-sm text-muted-foreground">
        Managing alerts arrives in the next lesson.
      </p>
    </div>
  )
}
