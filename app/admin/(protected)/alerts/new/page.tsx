import Link from "next/link"
import { AlertForm } from "@/components/admin/alert-form"
import { emptyRaw } from "@/lib/alerts/form"

export default function NewAlertPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href="/admin/alerts" className="text-label-sm text-brand">
        ← Official alerts
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-display-lg">New alert</h1>
        <p className="text-body-sm text-muted-foreground">
          Copy each field from NAFDAC&apos;s notice exactly. It saves as a
          draft. Nobody sees it until you publish.
        </p>
      </div>
      <AlertForm initial={emptyRaw()} />
    </div>
  )
}
