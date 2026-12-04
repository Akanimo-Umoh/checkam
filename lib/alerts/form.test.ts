import { describe, expect, it } from "vitest"
import {
  emptyRaw,
  isNafdacUrl,
  parseAlertForm,
  splitList,
  type AlertRaw,
} from "./form"

function filled(over: Partial<AlertRaw> = {}): AlertRaw {
  return {
    ...emptyRaw(),
    kind: "recall",
    title: "Test notice",
    summary: "Test only.",
    productNames: "Testamol 500 mg Tablets",
    sourceUrl: "https://nafdac.gov.ng/test-notice",
    issuedOn: "2026-11-20",
    ...over,
  }
}

describe("splitList", () => {
  it("takes one item per line, trimmed, without repeats", () => {
    expect(splitList(" Testamol \n\nTESTAMOL\nOther")).toEqual([
      "Testamol",
      "Other",
    ])
  })
  it("also splits batches on commas", () => {
    expect(splitList("AX0877, AX0878;AX0879", { commas: true })).toEqual([
      "AX0877",
      "AX0878",
      "AX0879",
    ])
  })
})

describe("isNafdacUrl", () => {
  it("accepts only https links on nafdac.gov.ng", () => {
    expect(isNafdacUrl("https://www.nafdac.gov.ng/public-alert")).toBe(true)
    expect(isNafdacUrl("http://nafdac.gov.ng/public-alert")).toBe(false)
    expect(isNafdacUrl("https://nafdac.gov.ng.evil.com/x")).toBe(false)
    expect(isNafdacUrl("https://evilnafdac.gov.ng/x")).toBe(false)
  })
})

describe("parseAlertForm", () => {
  it("accepts a complete alert", () => {
    const r = parseAlertForm(filled({ batchNumbers: "AX0877\nAX0878" }))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.values.batchNumbers).toEqual(["AX0877", "AX0878"])
  })
  it("needs a product name or a NAFDAC number", () => {
    const r = parseAlertForm(filled({ productNames: "", nafdacNos: "" }))
    expect(r.ok === false && r.errors.productNames).toBeTruthy()
  })
  it("rejects a date that doesn't exist", () => {
    const r = parseAlertForm(filled({ issuedOn: "2026-02-30" }))
    expect(r.ok === false && r.errors.issuedOn).toBeTruthy()
  })
  it("rejects an unknown kind", () => {
    const r = parseAlertForm(filled({ kind: "rumour" }))
    expect(r.ok === false && r.errors.kind).toBeTruthy()
  })
  it("stores an empty alert number as nothing", () => {
    const r = parseAlertForm(filled({ alertNo: "   " }))
    expect(r.ok && r.values.alertNo).toBeNull()
  })
})
