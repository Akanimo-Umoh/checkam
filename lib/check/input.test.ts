import { describe, expect, it } from "vitest"
import { evaluateCheck } from "./evaluate"
import { inputProblems } from "./input"

const ctx = { latestRefreshId: 1, today: "2026-12-04" }

describe("inputProblems", () => {
  it("reports both empty fields at once", () => {
    expect(inputProblems(" ", "")).toEqual({
      nafdacNo: "missing_number",
      productName: "missing_name",
    })
  })

  it("flags a name made only of form words", () => {
    expect(inputProblems("A4-3489", "tablets 500mg")).toEqual({
      productName: "name_too_vague",
    })
  })

  it("agrees with the server's check", () => {
    for (const [no, name] of [
      ["", "Amatem"],
      ["A4-3489", ""],
      ["A4-3489", "syrup"],
    ]) {
      const server = evaluateCheck({ nafdacNo: no, productName: name }, [], ctx)
      const browser = inputProblems(no, name)
      const first = browser.nafdacNo ?? browser.productName
      expect(server).toEqual({ kind: "unverified", reason: first })
    }
  })
})
