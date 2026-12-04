import Link from "next/link"
import { NewAlert } from "@/components/admin/new-alert"

// Fetching NAFDAC's page plus the AI call can take a few seconds.
export const maxDuration = 60

export default function NewAlertPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href="/admin/alerts" className="text-label-sm text-brand">
        ← Official alerts
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-display-lg">New alert</h1>
        <p className="text-body-sm text-muted-foreground">
          Every new alert is a draft. Nobody sees it until you publish.
        </p>
      </div>
      <NewAlert />
    </div>
  )
}
