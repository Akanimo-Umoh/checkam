import { nameScore } from "@/lib/check/names"
import { normaliseNafdac } from "@/lib/nafdac/normalise"
import type { AlertCheck, AlertInput, AlertRecord } from "./types"

/** "ax-0877 " -> "AX0877". Same rule as public.normalise_batch in the database. */
export function normaliseBatch(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "")
}

/**
 * Real batch numbers are short and contain digits: "DFG4606A", "AX0877".
 * Typed text like "I can't find it" is not a batch number.
 */
export function looksLikeBatch(value: string): boolean {
  const batch = normaliseBatch(value)
  return batch.length >= 3 && batch.length <= 20 && /\d/.test(batch)
}

/**
 * Every meaningful word on each side is found on the other (typos allowed).
 * "Postinor" matches "Postinor 2", but "Paracetamol" does NOT match "Emzor Paracetamol".
 */
export function strongNameMatch(a: string, b: string): boolean {
  return nameScore(a, b) === 1 && nameScore(b, a) === 1
}

type Concern = "number" | "name" | "unaffected" | null

/** How (if at all) this alert concerns the user's pack. */
function concern(alert: AlertRecord, number: string, name: string): Concern {
  const same = (n: string) => normaliseNafdac(n) === number

  // NAFDAC said this registered number is NOT affected: that wins over everything.
  if (number && alert.unaffectedNafdacNos.some(same)) return "unaffected"
  if (number && alert.nafdacNos.some(same)) return "number"
  // Fake packs often carry a made-up number, so the name counts on its own.
  if (name !== "" && alert.productNames.some((p) => strongNameMatch(name, p)))
    return "name"
  return null
}

type Found = { alert: AlertRecord; via: "number" | "name" }

/**
 * Runs before the registration check. Give it the published alerts that might
 * apply (extra ones are fine) and it decides what the user must see first.
 */
export function checkAlerts(
  input: AlertInput,
  alerts: AlertRecord[]
): AlertCheck {
  const number = normaliseNafdac(input.nafdacNo ?? "")
  const name = (input.productName ?? "").trim()
  const batch = normaliseBatch(input.batchNo ?? "")

  const scored = alerts.map((alert) => ({
    alert,
    via: concern(alert, number, name),
  }))
  const relevant = scored
    .filter((s): s is Found => s.via === "number" || s.via === "name")
    .sort((a, b) => b.alert.issuedOn.localeCompare(a.alert.issuedOn)) // newest first
  const unaffected = scored
    .filter((s) => s.via === "unaffected")
    .map((s) => s.alert)

  if (relevant.length === 0) {
    return unaffected.length > 0
      ? { kind: "lookalike", alerts: unaffected }
      : { kind: "none" }
  }

  // 1. An alert with no batches covers every pack of the product.
  const productWide = relevant.find((r) => r.alert.batchNumbers.length === 0)
  if (productWide) {
    return {
      kind: "alert",
      alert: productWide.alert,
      scope: "product",
      via: productWide.via,
    }
  }

  // 2. Every remaining alert names batches. Without the user's batch we must ask.
  if (!batch)
    return { kind: "needs_batch", alerts: relevant.map((r) => r.alert) }

  const hit = relevant.find((r) =>
    r.alert.batchNumbers.some((b) => normaliseBatch(b) === batch)
  )
  if (hit)
    return { kind: "alert", alert: hit.alert, scope: "batch", via: hit.via }

  return { kind: "batch_not_listed", alerts: relevant.map((r) => r.alert) }
}
