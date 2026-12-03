import { createClient } from "@/lib/supabase/server"
import { normaliseNafdac } from "@/lib/nafdac/normalise"
import { evaluateCheck } from "./evaluate"
import {
  isInputProblem,
  MEDICINE_COLUMNS,
  resultProductId,
  resultReason,
  todayInLagos,
  toRecord,
  type MedicineRow,
} from "./records"
import type { CheckInput, CheckResult } from "./types"

export type CheckMethod = "typed" | "scan" | "search"

export interface CheckOutcome {
  result: CheckResult
  /** When the NAFDAC data we checked against was last refreshed (shown on the result). */
  dataUpdatedAt: string | null
}

const SYSTEM_ERROR: CheckResult = { kind: "unverified", reason: "system_error" }

/** Server only: reads the records for a number, runs the check, saves it. */
export async function runCheck(
  input: CheckInput,
  method: CheckMethod = "typed"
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
    return { result: SYSTEM_ERROR, dataUpdatedAt: null }
  }

  // 2. Every record with this number, current or delisted (the check needs both).
  let rows: MedicineRow[] = []
  if (number) {
    const { data, error } = await supabase
      .from("medicines")
      .select(MEDICINE_COLUMNS)
      .eq("nafdac_no_norm", number)
    if (error) {
      console.error("Check: medicines query failed", error.message)
      return { result: SYSTEM_ERROR, dataUpdatedAt: refresh.data.finished_at }
    }
    rows = (data ?? []) as MedicineRow[]
  }

  // 3. The decision itself: the pure function from Lesson 7.
  const result = evaluateCheck(input, rows.map(toRecord), {
    latestRefreshId: refresh.data.id,
    today: todayInLagos(),
  })

  // 4. Save it. A failed save is logged, never shown: the person still gets their answer.
  if (!isInputProblem(result)) {
    const { error } = await supabase.from("checks").insert({
      method,
      nafdac_no_input: input.nafdacNo.slice(0, 40),
      product_name_input: input.productName.slice(0, 200),
      nafdac_no_norm: number || null,
      result_kind: result.kind,
      result_reason: resultReason(result),
      product_id: resultProductId(result),
      refresh_id: refresh.data.id,
    })
    if (error) console.error("Check: could not save", error.message)
  }

  return { result, dataUpdatedAt: refresh.data.finished_at }
}
