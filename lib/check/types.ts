/** One NAFDAC record, as the check needs it (a slice of the medicines table). */
export interface MedicineRecord {
  productId: string
  nafdacNo: string | null
  name: string // product_name_display
  maker: string | null // applicant_display
  status: string | null // e.g. "Active", "Ongoing Renewal"
  expiryDate: string | null // YYYY-MM-DD
  refreshId: number | null // which load last saw it
  lastSeenAt: string // ISO time
  form?: string | null // e.g. "Tablet", "Capsule": shown on the result card
  strength?: string | null // e.g. "80 mg; 480 mg": shown on the result card
}

/** What the user gives us. */
export interface CheckInput {
  nafdacNo: string
  productName: string
}

/** Facts about "now", passed in so tests are repeatable. */
export interface CheckContext {
  latestRefreshId: number // the last successful Greenbook load
  today: string // YYYY-MM-DD
}

export type Registration =
  "active" | "renewal_in_progress" | "expired" | "unknown"

export interface ScoredRecord {
  record: MedicineRecord
  nameScore: number // 0 to 1: share of the user's words found in the record name
  registration: Registration
}

export type CheckResult =
  | {
      kind: "matched"
      match: ScoredRecord
      sharedWith: MedicineRecord[] // other products/forms on this number (never old renewal records)
    }
  | { kind: "unmatched"; reason: "number_not_found"; nafdacNo: string }
  | {
      kind: "unmatched"
      reason: "number_belongs_to_other"
      nafdacNo: string
      registeredTo: MedicineRecord[]
    }
  | { kind: "unmatched"; reason: "no_longer_listed"; match: ScoredRecord }
  | {
      kind: "unverified"
      reason:
        "missing_number" | "missing_name" | "name_too_vague" | "system_error"
    }
