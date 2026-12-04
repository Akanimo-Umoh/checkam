import type { CheckResult, MedicineRecord } from "./types"

/** One medicines row, with only the columns the check reads. */
export interface MedicineRow {
  product_id: string
  nafdac_no: string | null
  product_name_display: string
  applicant_display: string | null
  status: string | null
  expiry_date: string | null
  refresh_id: number | null
  last_seen_at: string
  form: string | null
  strength: string | null
}

export const MEDICINE_COLUMNS =
  "product_id, nafdac_no, product_name_display, applicant_display, status, expiry_date, refresh_id, last_seen_at, form, strength"

/** Database row (snake_case) -> the shape lib/check works with. */
export function toRecord(row: MedicineRow): MedicineRecord {
  return {
    productId: row.product_id,
    nafdacNo: row.nafdac_no,
    name: row.product_name_display,
    maker: row.applicant_display,
    status: row.status,
    expiryDate: row.expiry_date,
    refreshId: row.refresh_id,
    lastSeenAt: row.last_seen_at,
    form: row.form,
    strength: row.strength,
  }
}

/**
 * Today's date in Nigeria as YYYY-MM-DD. The server runs in UTC, so between
 * midnight and 1am Lagos time, "today" in UTC would still be yesterday.
 */
export function todayInLagos(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

/** The NAFDAC record the result is about, if there is one. */
export function resultProductId(result: CheckResult): string | null {
  if (result.kind === "matched") return result.match.record.productId
  if (result.kind === "alert") return result.record?.productId ?? null
  if (result.kind === "unmatched" && result.reason === "no_longer_listed") {
    return result.match.record.productId
  }
  return null
}

/** The alert the result showed, if any. */
export function resultAlertId(result: CheckResult): string | null {
  return result.kind === "alert" ? result.alert.id : null
}

export function resultReason(result: CheckResult): string | null {
  return "reason" in result ? result.reason : null
}

/**
 * A missing number, a missing name or a name made only of words like "tablets" is a
 * typing problem, not a check: it isn't saved and won't use up a free check.
 */
export function isInputProblem(result: CheckResult): boolean {
  return result.kind === "unverified" && result.reason !== "system_error"
}
