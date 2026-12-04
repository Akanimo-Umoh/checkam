export type AlertKind = "recall" | "falsified" | "unregistered" | "safety"

/** One published NAFDAC alert, as the matcher needs it. */
export interface AlertRecord {
  id: string
  kind: AlertKind
  alertNo: string | null
  title: string
  summary: string
  productNames: string[]
  nafdacNos: string[] // the product(s) the alert is about
  unaffectedNafdacNos: string[] // registered look-alikes NAFDAC says are NOT affected
  batchNumbers: string[] // empty = every batch is affected
  sourceUrl: string
  issuedOn: string // YYYY-MM-DD
}

export interface AlertInput {
  nafdacNo: string
  productName: string
  batchNo?: string | null
}

export type AlertCheck =
  /** No alert concerns this product. */
  | { kind: "none" }
  /** An alert applies, found by the user's number or by the product name. */
  | {
      kind: "alert"
      alert: AlertRecord
      scope: "product" | "batch"
      via: "number" | "name"
    }
  /** Alerts name specific batches and we don't know the user's batch yet: ask. */
  | { kind: "needs_batch"; alerts: AlertRecord[] }
  /** Alerts name specific batches, and the user's batch isn't one of them. */
  | { kind: "batch_not_listed"; alerts: AlertRecord[] }
  /** The user's number is a registered look-alike these alerts say is NOT affected. */
  | { kind: "lookalike"; alerts: AlertRecord[] }
