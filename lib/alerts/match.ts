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

/** Is this alert about the product the user has? Its number, or its name. */
function concerns(alert: AlertRecord, number: string, name: string): boolean {
  if (number && alert.nafdacNos.some((n) => normaliseNafdac(n) === number)) {
    return true
  }
  // Fake packs often carry a made-up number, so the name counts on its own.
  return name !== "" && alert.productNames.some((p) => strongNameMatch(name, p))
}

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

  const relevant = alerts
    .filter((a) => concerns(a, number, name))
    .sort((a, b) => b.issuedOn.localeCompare(a.issuedOn)) // newest first

  if (relevant.length === 0) return { kind: "none" }

  // 1. An alert with no batches covers every pack of the product.
  const productWide = relevant.find((a) => a.batchNumbers.length === 0)
  if (productWide)
    return { kind: "alert", alert: productWide, scope: "product" }

  // 2. Every remaining alert names batches. Without the user's batch we must ask.
  if (!batch) return { kind: "needs_batch", alerts: relevant }

  const hit = relevant.find((a) =>
    a.batchNumbers.some((b) => normaliseBatch(b) === batch)
  )
  if (hit) return { kind: "alert", alert: hit, scope: "batch" }

  return { kind: "batch_not_listed", alerts: relevant }
}
