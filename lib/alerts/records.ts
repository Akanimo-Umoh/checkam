import type { AlertKind, AlertRecord } from "./types"

/** An alerts row, with only the columns the check reads. */
export interface AlertRow {
  id: string
  kind: AlertKind
  alert_no: string | null
  title: string
  summary: string
  product_names: string[]
  nafdac_nos: string[]
  unaffected_nafdac_nos: string[]
  batch_numbers: string[]
  source_url: string
  issued_on: string
}

export const ALERT_COLUMNS =
  "id, kind, alert_no, title, summary, product_names, nafdac_nos, unaffected_nafdac_nos, batch_numbers, source_url, issued_on"

export function toAlert(row: AlertRow): AlertRecord {
  return {
    id: row.id,
    kind: row.kind,
    alertNo: row.alert_no,
    title: row.title,
    summary: row.summary,
    productNames: row.product_names,
    nafdacNos: row.nafdac_nos,
    unaffectedNafdacNos: row.unaffected_nafdac_nos,
    batchNumbers: row.batch_numbers,
    sourceUrl: row.source_url,
    issuedOn: row.issued_on,
  }
}
