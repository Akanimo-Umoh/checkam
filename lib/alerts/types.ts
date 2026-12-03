export type AlertKind = "recall" | "falsified" | "unregistered" | "safety"

/** One published NAFDAC alert, as the matcher needs it. */
export interface AlertRecord {
  id: string
  kind: AlertKind
  alertNo: string | null
  title: string
  summary: string
  productNames: string[]
  nafdacNos: string[]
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
  /** An alert applies: to the whole product, or to the user's batch. */
  | { kind: "alert"; alert: AlertRecord; scope: "product" | "batch" }
  /** Alerts name specific batches and we don't know the user's batch yet: ask. */
  | { kind: "needs_batch"; alerts: AlertRecord[] }
  /** Alerts name specific batches, and the user's batch isn't one of them. */
  | { kind: "batch_not_listed"; alerts: AlertRecord[] }
