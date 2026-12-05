import type { AlertKind } from "./types"

export const ALERT_KINDS: AlertKind[] = [
  "recall",
  "falsified",
  "unregistered",
  "safety",
]

export const ALERT_KIND_LABELS: Record<AlertKind, string> = {
  recall: "Recall",
  falsified: "Falsified product",
  unregistered: "Unregistered product",
  safety: "Safety alert",
}

export const ALERT_FIELDS = [
  "kind",
  "alertNo",
  "title",
  "summary",
  "productNames",
  "nafdacNos",
  "unaffectedNafdacNos",
  "batchNumbers",
  "manufacturer",
  "sourceUrl",
  "issuedOn",
] as const

export type AlertField = (typeof ALERT_FIELDS)[number]

/** What the form sends: every field as text. Lists are one item per line. */
export type AlertRaw = Record<AlertField, string>

export interface AlertValues {
  kind: AlertKind
  alertNo: string | null
  title: string
  summary: string
  productNames: string[]
  nafdacNos: string[]
  unaffectedNafdacNos: string[]
  batchNumbers: string[]
  manufacturer: string | null
  sourceUrl: string
  issuedOn: string
}

export type AlertErrors = Partial<Record<AlertField, string>>

export type ParseResult =
  { ok: true; values: AlertValues } | { ok: false; errors: AlertErrors }

/** The alerts columns the form edits. */
export interface AlertDbRow {
  kind: AlertKind
  alert_no: string | null
  title: string
  summary: string
  product_names: string[]
  nafdac_nos: string[]
  unaffected_nafdac_nos: string[]
  batch_numbers: string[]
  manufacturer: string | null
  source_url: string
  issued_on: string
}

/** One item per line (and per comma, for numbers and batches). Trimmed, no repeats. */
export function splitList(text: string, { commas = false } = {}): string[] {
  const parts = text.split(commas ? /[\r\n,;]+/ : /\r?\n/)
  const seen = new Set<string>()
  const items: string[] = []
  for (const part of parts) {
    const item = part.trim().replace(/\s+/g, " ")
    if (item && !seen.has(item.toUpperCase())) {
      seen.add(item.toUpperCase())
      items.push(item)
    }
  }
  return items
}

/** Only https links on nafdac.gov.ng or its subdomains (www.nafdac.gov.ng). */
export function isNafdacUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (
      url.protocol === "https:" &&
      (url.hostname === "nafdac.gov.ng" ||
        url.hostname.endsWith(".nafdac.gov.ng"))
    )
  } catch {
    return false
  }
}

/** A real calendar date in YYYY-MM-DD (so 2026-02-30 is rejected). */
function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T12:00:00Z`)
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  )
}

export function parseAlertForm(raw: AlertRaw): ParseResult {
  const errors: AlertErrors = {}

  const kind = raw.kind as AlertKind
  if (!ALERT_KINDS.includes(kind)) errors.kind = "Pick the kind of alert."

  const title = raw.title.trim()
  if (!title) errors.title = "Copy the notice's title."

  const summary = raw.summary.trim()
  if (!summary)
    errors.summary = "Write one or two plain sentences from the notice."

  const productNames = splitList(raw.productNames)
  const nafdacNos = splitList(raw.nafdacNos, { commas: true })
  const unaffectedNafdacNos = splitList(raw.unaffectedNafdacNos, {
    commas: true,
  })
  const batchNumbers = splitList(raw.batchNumbers, { commas: true })
  if (productNames.length === 0 && nafdacNos.length === 0) {
    errors.productNames = "Add at least one product name or NAFDAC number."
  }

  const sourceUrl = raw.sourceUrl.trim()
  if (!isNafdacUrl(sourceUrl)) {
    errors.sourceUrl =
      "Paste the notice's link from nafdac.gov.ng (starting https://)."
  }

  const issuedOn = raw.issuedOn.trim()
  if (!isRealDate(issuedOn))
    errors.issuedOn = "Use the date printed on the notice."

  if (Object.keys(errors).length > 0) return { ok: false, errors }

  return {
    ok: true,
    values: {
      kind,
      alertNo: raw.alertNo.trim() || null,
      title,
      summary,
      productNames,
      nafdacNos,
      unaffectedNafdacNos,
      batchNumbers,
      manufacturer: raw.manufacturer.trim() || null,
      sourceUrl: new URL(sourceUrl).href,
      issuedOn,
    },
  }
}

export function toAlertRow(v: AlertValues): AlertDbRow {
  return {
    kind: v.kind,
    alert_no: v.alertNo,
    title: v.title,
    summary: v.summary,
    product_names: v.productNames,
    nafdac_nos: v.nafdacNos,
    unaffected_nafdac_nos: v.unaffectedNafdacNos,
    batch_numbers: v.batchNumbers,
    manufacturer: v.manufacturer,
    source_url: v.sourceUrl,
    issued_on: v.issuedOn,
  }
}

export function rowToRaw(r: AlertDbRow): AlertRaw {
  return {
    kind: r.kind,
    alertNo: r.alert_no ?? "",
    title: r.title,
    summary: r.summary,
    productNames: r.product_names.join("\n"),
    nafdacNos: r.nafdac_nos.join("\n"),
    unaffectedNafdacNos: r.unaffected_nafdac_nos.join("\n"),
    batchNumbers: r.batch_numbers.join("\n"),
    manufacturer: r.manufacturer ?? "",
    sourceUrl: r.source_url,
    issuedOn: r.issued_on,
  }
}

export function emptyRaw(): AlertRaw {
  return {
    kind: "recall",
    alertNo: "",
    title: "",
    summary: "",
    productNames: "",
    nafdacNos: "",
    unaffectedNafdacNos: "",
    batchNumbers: "",
    manufacturer: "",
    sourceUrl: "",
    issuedOn: "",
  }
}
