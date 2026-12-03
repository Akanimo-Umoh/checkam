import { describe, expect, it } from "vitest"
import {
  isInputProblem,
  resultProductId,
  todayInLagos,
  toRecord,
  type MedicineRow,
} from "./records"

const row: MedicineRow = {
  product_id: "7255",
  nafdac_no: "A4-3489",
  product_name_display: "Amatem Forte Tablets",
  applicant_display: "Elbe Pharma Nigeria Limited",
  status: "Active",
  expiry_date: "2029-03-26",
  refresh_id: 5,
  last_seen_at: "2026-12-02T13:47:54Z",
  form: "Tablet",
  strength: "80 mg; 480 mg",
}

describe("toRecord", () => {
  it("maps a database row to a check record", () => {
    const r = toRecord(row)
    expect(r.name).toBe("Amatem Forte Tablets")
    expect(r.maker).toBe("Elbe Pharma Nigeria Limited")
    expect(r.form).toBe("Tablet")
    expect(r.strength).toBe("80 mg; 480 mg")
  })
})

describe("todayInLagos", () => {
  it("uses Nigerian time, not UTC", () => {
    // 23:30 UTC on 1 Dec is 00:30 on 2 Dec in Lagos
    expect(todayInLagos(new Date("2026-12-01T23:30:00Z"))).toBe("2026-12-02")
  })
})

describe("what gets saved", () => {
  it("treats a missing number as a typing problem, not a check", () => {
    expect(
      isInputProblem({ kind: "unverified", reason: "missing_number" })
    ).toBe(true)
  })
  it("still saves a system error", () => {
    expect(isInputProblem({ kind: "unverified", reason: "system_error" })).toBe(
      false
    )
  })
  it("has no product for a number that isn't on record", () => {
    expect(
      resultProductId({
        kind: "unmatched",
        reason: "number_not_found",
        nafdacNo: "B4-9999",
      })
    ).toBeNull()
  })
})
