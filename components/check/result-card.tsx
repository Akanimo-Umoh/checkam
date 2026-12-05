import {
  CircleAlert,
  CircleCheck,
  CircleHelp,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import type { CheckState } from "@/app/check/actions"
import { buttonVariants } from "@/components/ui/button"
import type { AlertRecord } from "@/lib/alerts/types"
import type {
  BatchNote,
  CheckResult,
  MedicineRecord,
  ScoredRecord,
} from "@/lib/check/types"
import { formatDate, formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import { SharedSheet } from "./shared-sheet"

const TONE: Record<CheckResult["kind"], { band: string; icon: LucideIcon }> = {
  matched: { band: "bg-matched-soft text-matched", icon: CircleCheck },
  unmatched: { band: "bg-unmatched-soft text-unmatched", icon: CircleAlert },
  unverified: { band: "bg-unverified-soft text-unverified", icon: CircleHelp },
  alert: { band: "bg-alert-soft text-alert", icon: TriangleAlert },
}

/** The NAFDAC record the card talks about, if there is one. */
function shownRecord(result: CheckResult): MedicineRecord | null {
  if (result.kind === "matched") return result.match.record
  if (result.kind === "alert") return result.record
  if (result.kind === "unmatched" && result.reason === "no_longer_listed") {
    return result.match.record
  }
  if (
    result.kind === "unmatched" &&
    result.reason === "number_belongs_to_other"
  ) {
    return result.registeredTo[0] ?? null
  }
  return null
}

interface ResultCardProps {
  state: NonNullable<CheckState>
  signedIn?: boolean
}

export function ResultCard({ state, signedIn = false }: ResultCardProps) {
  const t = useTranslations("result")
  const { result, dataUpdatedAt, batchNote, lookalikes } = state
  const { band, icon: Icon } = TONE[result.kind]
  const record = shownRecord(result)

  let reason: string | null = null
  if (result.kind === "unmatched") {
    if (result.reason === "number_not_found") {
      reason = t("unmatched.notFound", { number: result.nafdacNo })
    } else if (result.reason === "number_belongs_to_other") {
      reason = t("unmatched.borrowed", { name: record?.name ?? "" })
    } else {
      reason = t("unmatched.noLongerListed", {
        date: formatDate(result.match.record.lastSeenAt),
      })
    }
  }

  const checked = [state.productName, state.nafdacNo, state.batchNo]
    .filter(Boolean)
    .join(" · ")

  return (
    <section
      aria-labelledby="result-title"
      className="overflow-hidden rounded-3xl border border-border bg-card"
    >
      <div className={cn("flex flex-col gap-3 p-5", band)}>
        <span className="inline-flex items-center gap-2 text-overline uppercase">
          <Icon className="size-4" aria-hidden="true" />
          {t(`${result.kind}.label`)}
        </span>
        <h2
          id="result-title"
          className="font-heading text-display-md text-foreground"
        >
          {t(`${result.kind}.title`)}
        </h2>
      </div>

      <div className="flex flex-col gap-5 p-5">
        {batchNote && <BatchNoteBox note={batchNote} batchNo={state.batchNo} />}

        {lookalikes.length > 0 && (
          <LookalikeNote
            alerts={lookalikes}
            number={record?.nafdacNo ?? state.nafdacNo}
          />
        )}

        {reason && <p className="text-label text-foreground">{reason}</p>}
        <p className="text-body-sm text-ink-2">{t(`${result.kind}.body`)}</p>

        {result.kind === "alert" && (
          <AlertDetails
            alert={result.alert}
            scope={result.scope}
            batchNo={state.batchNo}
          />
        )}

        {record && (
          <RecordDetails
            record={record}
            match={result.kind === "matched" ? result.match : null}
          />
        )}

        {result.kind === "matched" && result.sharedWith.length > 0 && (
          <SharedSheet
            number={result.match.record.nafdacNo ?? state.nafdacNo}
            others={result.sharedWith}
            signedIn={signedIn}
          />
        )}

        <div className="flex flex-col gap-1 rounded-xl bg-muted px-4 py-3">
          <span className="text-overline text-muted-foreground uppercase">
            {t("youChecked")}
          </span>
          <span className="text-label-sm">{checked}</span>
        </div>

        <p className="text-meta text-muted-foreground">
          {dataUpdatedAt
            ? t("source", { date: formatDateTime(dataUpdatedAt) })
            : t("sourceNoDate")}
        </p>
      </div>
    </section>
  )
}

function AlertDetails({
  alert,
  scope,
  batchNo,
}: {
  alert: AlertRecord
  scope: "product" | "batch"
  batchNo: string
}) {
  const t = useTranslations("result.alert")

  return (
    <div className="flex flex-col gap-3 rounded-xl border-[1.5px] border-alert/30 p-4">
      <span className="text-overline text-alert uppercase">
        {t(`kinds.${alert.kind}`)}
      </span>
      <p className="text-title">{alert.title}</p>
      <p className="text-body-sm text-ink-2">{alert.summary}</p>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body-sm">
        {alert.alertNo && (
          <>
            <dt className="text-muted-foreground">{t("alertNo")}</dt>
            <dd>{alert.alertNo}</dd>
          </>
        )}
        <dt className="text-muted-foreground">{t("issued")}</dt>
        <dd>{formatDate(alert.issuedOn)}</dd>
        {alert.productNames.length > 0 && (
          <>
            <dt className="text-muted-foreground">{t("products")}</dt>
            <dd>{alert.productNames.join(", ")}</dd>
          </>
        )}
        <dt className="text-muted-foreground">{t("batches")}</dt>
        <dd>
          {scope === "product"
            ? t("allBatches")
            : alert.batchNumbers.join(", ")}
        </dd>
      </dl>

      {scope === "batch" && batchNo && (
        <p className="text-label-sm text-alert">
          {t("batchListed", { batch: batchNo })}
        </p>
      )}

      <a
        href={alert.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({ variant: "outline" })}
      >
        {t("readNotice")}
      </a>
    </div>
  )
}

function BatchNoteBox({ note, batchNo }: { note: BatchNote; batchNo: string }) {
  const t = useTranslations("result.batchNote")
  const batches = [...new Set(note.alerts.flatMap((a) => a.batchNumbers))].join(
    ", "
  )

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-alert-soft p-4">
      <p className="text-body-sm text-foreground">
        {note.batchKnown
          ? t("known", { batches, batch: batchNo })
          : t("unknown", { batches })}
      </p>
      {note.alerts.map((a) => (
        <a
          key={a.id}
          href={a.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-label-sm text-brand underline-offset-4 hover:underline"
        >
          {t("readNotice")}
          {a.alertNo ? ` · ${a.alertNo}` : ""}
        </a>
      ))}
    </div>
  )
}

function RecordDetails({
  record,
  match,
}: {
  record: MedicineRecord
  match: ScoredRecord | null
}) {
  const t = useTranslations("result")
  const formAndStrength = [record.form, record.strength]
    .filter(Boolean)
    .join(" · ")

  return (
    <div className="flex flex-col gap-3">
      <span className="text-overline text-muted-foreground uppercase">
        {t("recordHeading")}
      </span>
      <p className="text-title">{record.name}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body-sm">
        <dt className="text-muted-foreground">{t("fields.number")}</dt>
        <dd>{record.nafdacNo}</dd>
        {record.maker && (
          <>
            <dt className="text-muted-foreground">{t("fields.maker")}</dt>
            <dd>{record.maker}</dd>
          </>
        )}
        {formAndStrength && (
          <>
            <dt className="text-muted-foreground">{t("fields.form")}</dt>
            <dd>{formAndStrength}</dd>
          </>
        )}
        {match && (
          <>
            <dt className="text-muted-foreground">
              {t("fields.registration")}
            </dt>
            <dd>
              <Registration match={match} />
            </dd>
          </>
        )}
      </dl>
    </div>
  )
}

function Registration({ match }: { match: ScoredRecord }) {
  const t = useTranslations("result.registration")
  const date = match.record.expiryDate
    ? formatDate(match.record.expiryDate)
    : ""

  switch (match.registration) {
    case "active":
      return <span>{t("active", { date })}</span>
    case "renewal_in_progress":
      return (
        <span className="flex flex-col gap-1">
          <span className="font-semibold">{t("renewal")}</span>
          <span className="text-meta text-muted-foreground">
            {t("renewalNote", { date })}
          </span>
        </span>
      )
    case "expired":
      return (
        <span className="flex flex-col gap-1">
          <span className="font-semibold text-unmatched">
            {t("expired", { date })}
          </span>
          <span className="text-meta text-muted-foreground">
            {t("expiredNote")}
          </span>
        </span>
      )
    default:
      return <span>{t("unknown")}</span>
  }
}

function LookalikeNote({
  alerts,
  number,
}: {
  alerts: AlertRecord[]
  number: string
}) {
  const t = useTranslations("result.lookalike")
  const names = [...new Set(alerts.flatMap((a) => a.productNames))].join(", ")

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-unmatched-soft p-4">
      <p className="text-body-sm text-foreground">
        {t("body", { names, number })}
      </p>
      {alerts.map((a) => (
        <a
          key={a.id}
          href={a.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-label-sm text-brand underline-offset-4 hover:underline"
        >
          {t("readNotice")}
          {a.alertNo ? ` · ${a.alertNo}` : ""}
        </a>
      ))}
    </div>
  )
}
