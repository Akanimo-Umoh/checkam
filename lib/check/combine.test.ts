import { describe, expect, it } from "vitest"
import type { AlertRecord } from "@/lib/alerts/types"
import { combineWithAlerts } from "./combine"
import type { CheckResult, MedicineRecord } from "./types"

const record: MedicineRecord = {
  productId: "p1",
  nafdacNo: "A4-1234",
  name: "Testamol 500 mg Tablets",
  maker: "Test Pharma Ltd",
  status: "Active",
  expiryDate: "2028-01-01",
  refreshId: 5,
  lastSeenAt: "2026-12-03T00:40:00Z",
}

const matched: CheckResult = {
  kind: "matched",
  match: { record, nameScore: 1, registration: "active" },
  sharedWith: [],
}

const testAlert: AlertRecord = {
  id: "a1",
  kind: "recall",
  alertNo: "Test Alert 001/2026",
  title: "Test alert",
  summary: "Test only.",
  productNames: ["Testamol"],
  nafdacNos: ["A4-1234"],
  unaffectedNafdacNos: [],
  batchNumbers: ["AX0877"],
  sourceUrl: "https://nafdac.gov.ng/test",
  issuedOn: "2026-11-20",
}

const noBatchUnknown = { batchUnknown: false }

describe("combineWithAlerts", () => {
  it("shows the alert instead of Matched, and keeps the record", () => {
    const c = combineWithAlerts(
      matched,
      { kind: "alert", alert: testAlert, scope: "batch", via: "number" },
      noBatchUnknown
    )
    expect(c.result.kind).toBe("alert")
    if (c.result.kind === "alert") expect(c.result.record?.productId).toBe("p1")
  })

  it("shows the alert even when the number belongs to another product", () => {
    const borrowed: CheckResult = {
      kind: "unmatched",
      reason: "number_belongs_to_other",
      nafdacNo: "A4-1234",
      registeredTo: [record],
    }
    const c = combineWithAlerts(
      borrowed,
      { kind: "alert", alert: testAlert, scope: "product", via: "number" },
      noBatchUnknown
    )
    expect(c.result.kind === "alert" && c.result.record).toBeNull()
  })

  it("asks for the batch before showing anything", () => {
    const c = combineWithAlerts(
      matched,
      { kind: "needs_batch", alerts: [testAlert] },
      noBatchUnknown
    )
    expect(c.batchQuestion).toHaveLength(1)
  })

  it("shows the result with a warning when the user can't find the batch", () => {
    const c = combineWithAlerts(
      matched,
      { kind: "needs_batch", alerts: [testAlert] },
      { batchUnknown: true }
    )
    expect(c.batchQuestion).toBeNull()
    expect(c.batchNote).toEqual({ alerts: [testAlert], batchKnown: false })
  })

  it("adds a note when the user's batch isn't on the alert", () => {
    const c = combineWithAlerts(
      matched,
      { kind: "batch_not_listed", alerts: [testAlert] },
      noBatchUnknown
    )
    expect(c.result.kind).toBe("matched")
    expect(c.batchNote?.batchKnown).toBe(true)
  })

  it("passes the result through when no alert applies", () => {
    const c = combineWithAlerts(matched, { kind: "none" }, noBatchUnknown)
    expect(c).toEqual({
      result: matched,
      batchQuestion: null,
      batchNote: null,
      lookalikes: [],
    })
  })

  it("doesn't call a registered look-alike unregistered", () => {
    const unregistered = {
      ...testAlert,
      kind: "unregistered" as const,
      batchNumbers: [],
    }
    const c = combineWithAlerts(
      matched,
      { kind: "alert", alert: unregistered, scope: "product", via: "name" },
      noBatchUnknown
    )
    expect(c.result.kind).toBe("matched")
    expect(c.lookalikes).toHaveLength(1)
  })

  it("still warns on a falsified alert found by name, even with a real number", () => {
    const falsified = {
      ...testAlert,
      kind: "falsified" as const,
      batchNumbers: [],
    }
    const c = combineWithAlerts(
      matched,
      { kind: "alert", alert: falsified, scope: "product", via: "name" },
      noBatchUnknown
    )
    expect(c.result.kind).toBe("alert")
  })
})
