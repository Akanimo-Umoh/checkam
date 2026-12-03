import { normaliseNafdac } from "@/lib/nafdac/normalise"
import {
  meaningfulTokens,
  NAME_MATCH_THRESHOLD,
  nameScore,
  sameProductName,
} from "./names"
import type {
  CheckContext,
  CheckInput,
  CheckResult,
  MedicineRecord,
  Registration,
  ScoredRecord,
} from "./types"

/** Registration state from NAFDAC's status and expiry date. */
export function registrationState(
  record: MedicineRecord,
  today: string
): Registration {
  const status = (record.status ?? "").toLowerCase()
  const expired = record.expiryDate !== null && record.expiryDate < today // YYYY-MM-DD compares as text
  if (status.includes("renewal"))
    return expired ? "renewal_in_progress" : "active"
  if (expired) return "expired"
  if (record.expiryDate) return "active"
  return "unknown"
}

const REGISTRATION_RANK: Record<Registration, number> = {
  active: 0,
  renewal_in_progress: 1,
  unknown: 2,
  expired: 3,
}

/** Best first: closest name, then healthiest registration, then latest expiry. */
function compareMatches(a: ScoredRecord, b: ScoredRecord): number {
  if (b.nameScore !== a.nameScore) return b.nameScore - a.nameScore
  const rank =
    REGISTRATION_RANK[a.registration] - REGISTRATION_RANK[b.registration]
  if (rank !== 0) return rank
  return (b.record.expiryDate ?? "").localeCompare(a.record.expiryDate ?? "")
}

/**
 * The core check. Pure: no database, no clock. Give it the records for the number
 * (extra records are fine; it filters by number itself) and it decides the result.
 */
export function evaluateCheck(
  input: CheckInput,
  records: MedicineRecord[],
  context: CheckContext
): CheckResult {
  const number = normaliseNafdac(input.nafdacNo ?? "")
  const name = (input.productName ?? "").trim()

  // 1-2. Missing or vague input: ask, don't guess.
  if (!number) return { kind: "unverified", reason: "missing_number" }
  if (!name) return { kind: "unverified", reason: "missing_name" }
  if (meaningfulTokens(name).length === 0) {
    return { kind: "unverified", reason: "name_too_vague" }
  }

  // 3. Is the number in NAFDAC's records at all?
  const sameNumber = records.filter(
    (r) => r.nafdacNo !== null && normaliseNafdac(r.nafdacNo) === number
  )
  if (sameNumber.length === 0) {
    return { kind: "unmatched", reason: "number_not_found", nafdacNo: number }
  }

  const scored = sameNumber.map((record) => ({
    record,
    nameScore: nameScore(name, record.name),
    registration: registrationState(record, context.today),
    current: record.refreshId === context.latestRefreshId,
  }))
  const strip = ({
    record,
    nameScore,
    registration,
  }: (typeof scored)[number]): ScoredRecord => ({
    record,
    nameScore,
    registration,
  })

  const nameMatches = scored.filter((s) => s.nameScore >= NAME_MATCH_THRESHOLD)

  // 4. Name matches a record NAFDAC lists today. Show only the latest record of it.
  const currentMatches = nameMatches
    .filter((s) => s.current)
    .map(strip)
    .sort(compareMatches)
  if (currentMatches.length > 0) {
    const match = currentMatches[0]

    // Other products on this number: current, different name, one entry per product.
    // Old renewal records of the same product share its name, so they're left out.
    const sharedWith: MedicineRecord[] = []
    for (const s of scored) {
      if (!s.current || sameProductName(s.record.name, match.record.name))
        continue
      if (sharedWith.some((r) => sameProductName(r.name, s.record.name)))
        continue
      sharedWith.push(s.record)
    }
    return { kind: "matched", match, sharedWith }
  }

  // 5. Name matches only a record NAFDAC has since removed.
  if (nameMatches.length > 0) {
    const [match] = nameMatches.map(strip).sort(compareMatches)
    return { kind: "unmatched", reason: "no_longer_listed", match }
  }

  // 6. The number belongs to something else: a borrowed number.
  const currentOthers = scored.filter((s) => s.current)
  const shown = (currentOthers.length > 0 ? currentOthers : scored).map(
    (s) => s.record
  )
  return {
    kind: "unmatched",
    reason: "number_belongs_to_other",
    nafdacNo: number,
    registeredTo: shown,
  }
}
