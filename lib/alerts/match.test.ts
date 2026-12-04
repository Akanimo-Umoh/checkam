import { describe, expect, it } from "vitest"
import {
  checkAlerts,
  looksLikeBatch,
  normaliseBatch,
  strongNameMatch,
} from "./match"
import type { AlertRecord } from "./types"

function alert(over: Partial<AlertRecord>): AlertRecord {
  return {
    id: "a1",
    kind: "recall",
    alertNo: "Test Alert 001/2026",
    title: "Test alert",
    summary: "Test only.",
    productNames: ["Testamol 500 mg Tablets"],
    nafdacNos: ["A4-1234"],
    unaffectedNafdacNos: [],
    batchNumbers: [],
    sourceUrl: "https://nafdac.gov.ng/test",
    issuedOn: "2026-11-20",
    ...over,
  }
}

describe("normaliseBatch", () => {
  it("ignores case, spaces and dashes", () => {
    expect(normaliseBatch(" ax-0877 ")).toBe("AX0877")
  })
})

describe("looksLikeBatch", () => {
  it("accepts batch numbers and rejects sentences", () => {
    expect(looksLikeBatch("DFG4606A")).toBe(true)
    expect(looksLikeBatch("ax-0877")).toBe(true)
    expect(looksLikeBatch("I can't find the batch number")).toBe(false)
    expect(looksLikeBatch("no")).toBe(false)
  })
})

describe("strongNameMatch", () => {
  it("matches when every word is found both ways", () => {
    expect(strongNameMatch("Postinor", "Postinor 2 Tablets")).toBe(true)
  })
  it("doesn't let a generic name match a branded alert", () => {
    expect(strongNameMatch("Paracetamol", "Emzor Paracetamol")).toBe(false)
  })
})

describe("checkAlerts", () => {
  it("finds nothing when no alert concerns the product", () => {
    expect(
      checkAlerts({ nafdacNo: "04-0000", productName: "Other" }, [alert({})])
    ).toEqual({ kind: "none" })
  })

  it("flags the whole product when the alert lists no batches", () => {
    const r = checkAlerts(
      { nafdacNo: " a4 – 1234 ", productName: "Testamol" },
      [alert({})]
    )
    expect(r).toMatchObject({ kind: "alert", scope: "product", via: "number" })
  })

  it("catches a fake pack by name even with a made-up number", () => {
    const fake = alert({ kind: "falsified", nafdacNos: [] })
    const r = checkAlerts({ nafdacNo: "B4-9998", productName: "Testamol" }, [
      fake,
    ])
    expect(r).toMatchObject({ kind: "alert", via: "name" })
  })

  it("asks for the batch when the alert names batches", () => {
    const r = checkAlerts({ nafdacNo: "A4-1234", productName: "Testamol" }, [
      alert({ batchNumbers: ["AX0877", "AX0878"] }),
    ])
    expect(r.kind).toBe("needs_batch")
  })

  it("matches the user's batch however it's typed", () => {
    const r = checkAlerts(
      { nafdacNo: "A4-1234", productName: "Testamol", batchNo: "ax 0878" },
      [alert({ batchNumbers: ["AX-0877", "AX-0878"] })]
    )
    expect(r).toMatchObject({ kind: "alert", scope: "batch" })
  })

  it("says when the user's batch isn't one of the listed batches", () => {
    const r = checkAlerts(
      { nafdacNo: "A4-1234", productName: "Testamol", batchNo: "ZZ1111" },
      [alert({ batchNumbers: ["AX0877"] })]
    )
    expect(r.kind).toBe("batch_not_listed")
  })

  it("puts a whole-product alert ahead of a batch alert", () => {
    const batchOnly = alert({
      id: "batch",
      batchNumbers: ["AX0877"],
      issuedOn: "2026-11-25",
    })
    const whole = alert({ id: "whole", issuedOn: "2026-10-01" })
    const r = checkAlerts({ nafdacNo: "A4-1234", productName: "Testamol" }, [
      batchOnly,
      whole,
    ])
    expect(r.kind === "alert" && r.alert.id).toBe("whole")
  })

  it("never alerts a registered look-alike the notice says is not affected", () => {
    const menofix = alert({
      kind: "unregistered",
      productNames: ["Menofix Capsules"],
      nafdacNos: [],
      unaffectedNafdacNos: ["A7-103321L", "A7-103342L"],
    })
    const r = checkAlerts({ nafdacNo: "a7-103321l", productName: "Menofix" }, [
      menofix,
    ])
    expect(r.kind).toBe("lookalike")
  })
})
