import { checkAlerts } from "@/lib/alerts/match"
import { ALERT_COLUMNS, toAlert, type AlertRow } from "@/lib/alerts/records"
import type { AlertRecord } from "@/lib/alerts/types"
import { normaliseNafdac } from "@/lib/nafdac/normalise"
import { createClient } from "@/lib/supabase/server"
import { combineWithAlerts } from "./combine"
import { evaluateCheck } from "./evaluate"
import {
  isInputProblem,
  MEDICINE_COLUMNS,
  resultAlertId,
  resultProductId,
  resultReason,
  todayInLagos,
  toRecord,
  type MedicineRow,
} from "./records"
import type { BatchNote, CheckInput, CheckResult } from "./types"

export type CheckMethod = "typed" | "scan" | "search"

export interface CheckOptions {
  method?: CheckMethod
  /** The user pressed "I can't find the batch number". */
  batchUnknown?: boolean
}

export interface CheckOutcome {
  result: CheckResult
  /** When the NAFDAC data we checked against was last refreshed (shown on the result). */
  dataUpdatedAt: string | null
  /** Ask for the batch before showing a result. */
  batchQuestion: AlertRecord[] | null
  /** Alert on other batches, shown under the result. */
  batchNote: BatchNote | null
  /** Alerts about a similarly named product that isn't the user's. */
  lookalikes: AlertRecord[]
}

const SYSTEM_ERROR: CheckResult = { kind: "unverified", reason: "system_error" }

function failed(dataUpdatedAt: string | null): CheckOutcome {
  return {
    result: SYSTEM_ERROR,
    dataUpdatedAt,
    batchQuestion: null,
    batchNote: null,
    lookalikes: [],
  }
}

/** Server only: alerts first, then the registration record. Saves the final answer. */
export async function runCheck(
  input: CheckInput,
  { method = "typed", batchUnknown = false }: CheckOptions = {}
): Promise<CheckOutcome> {
  const supabase = await createClient()
  const number = normaliseNafdac(input.nafdacNo ?? "")

  // 1. Which load counts as "today's list"? The last successful one.
  const refresh = await supabase
    .from("data_refreshes")
    .select("id, finished_at")
    .eq("status", "success")
    .order("finished_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (refresh.error || !refresh.data) {
    console.error("Check: no data load found", refresh.error?.message)
    return failed(null)
  }
  const dataUpdatedAt: string = refresh.data.finished_at

  // 2. The records for this number and the published alerts, at the same time.
  const [medicines, alerts] = await Promise.all([
    number
      ? supabase
          .from("medicines")
          .select(MEDICINE_COLUMNS)
          .eq("nafdac_no_norm", number)
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from("alerts")
      .select(ALERT_COLUMNS)
      .eq("status", "published")
      .order("issued_on", { ascending: false })
      .limit(500),
  ])

  // No silent "Matched" if we couldn't look at the alerts.
  if (medicines.error || alerts.error) {
    console.error(
      "Check: lookup failed",
      medicines.error?.message,
      alerts.error?.message
    )
    return failed(dataUpdatedAt)
  }

  // 3. The registration result (Lesson 7's pure function).
  const registration = evaluateCheck(
    input,
    ((medicines.data ?? []) as MedicineRow[]).map(toRecord),
    { latestRefreshId: refresh.data.id, today: todayInLagos() }
  )

  // Typing problems go straight back to the form: nothing to check or save yet.
  if (isInputProblem(registration)) {
    return {
      result: registration,
      dataUpdatedAt,
      batchQuestion: null,
      batchNote: null,
      lookalikes: [],
    }
  }

  // 4. Official alerts decide first.
  const alertCheck = checkAlerts(
    input,
    ((alerts.data ?? []) as AlertRow[]).map(toAlert)
  )
  const combined = combineWithAlerts(registration, alertCheck, { batchUnknown })

  // 5. Save the final answer. A batch question isn't an answer yet.
  if (!combined.batchQuestion) {
    const { error } = await supabase.from("checks").insert({
      method,
      nafdac_no_input: input.nafdacNo.slice(0, 40),
      product_name_input: input.productName.slice(0, 200),
      batch_no_input: input.batchNo ? input.batchNo.slice(0, 40) : null,
      nafdac_no_norm: number || null,
      result_kind: combined.result.kind,
      result_reason: resultReason(combined.result),
      product_id: resultProductId(combined.result),
      alert_id: resultAlertId(combined.result),
      refresh_id: refresh.data.id,
    })
    if (error) console.error("Check: could not save", error.message)
  }

  return { ...combined, dataUpdatedAt }
}
