import { cn } from "@/lib/utils"

const STYLES: Record<string, string> = {
  draft: "bg-unverified-soft text-unverified",
  published: "bg-matched-soft text-matched",
  withdrawn: "bg-muted text-muted-foreground",
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-small capitalize",
        STYLES[status] ?? STYLES.withdrawn
      )}
    >
      {status}
    </span>
  )
}
