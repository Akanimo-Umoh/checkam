import { describe, expect, it } from "vitest"
import { evaluateCheck, registrationState } from "./evaluate"
import { nameScore, tokensMatch } from "./names"
import type { CheckContext, MedicineRecord } from "./types"

const ctx: CheckContext = { latestRefreshId: 4, today: "2026-12-01" }

function record(over: Partial<MedicineRecord>): MedicineRecord {
  return {
    productId: "p1",
    nafdacNo: "04-0000",
    name: "Paracetamol 500 mg Tablets",
    maker: "Sample Pharma Ltd",
    status: "Active",
    expiryDate: "2028-05-01",
    refreshId: 4,
    lastSeenAt: "2026-12-01T02:17:00Z",
    ...over,
  }
}

const paracetamol = record({})
const vitaminC = record({
  productId: "p2",
  nafdacNo: "04-0001",
  name: "Vitamin C Syrup 100 mg/5 mL",
})

describe("names", () => {
  it("allows small typos in long words only", () => {
    expect(tokensMatch("paracetmol", "paracetamol")).toBe(true)
    expect(tokensMatch("zinc", "zing")).toBe(false) // 4 letters: must be exact
  })
  it("ignores form and dose words", () => {
    expect(
      nameScore("Paracetamol tablets 500mg", "Paracetamol 500 mg Tablets")
    ).toBe(1)
  })
})

describe("input problems -> Unverified", () => {
  it("asks for the number when it's missing", () => {
    expect(
      evaluateCheck(
        { nafdacNo: "  ", productName: "Paracetamol" },
        [paracetamol],
        ctx
      )
    ).toEqual({ kind: "unverified", reason: "missing_number" })
  })
  it("asks for the name when it's missing", () => {
    expect(
      evaluateCheck(
        { nafdacNo: "04-0000", productName: "" },
        [paracetamol],
        ctx
      )
    ).toEqual({ kind: "unverified", reason: "missing_name" })
  })
  it("asks for a real name when it's only generic words", () => {
    expect(
      evaluateCheck(
        { nafdacNo: "04-0000", productName: "tablets 500mg" },
        [paracetamol],
        ctx
      )
    ).toEqual({ kind: "unverified", reason: "name_too_vague" })
  })
})

describe("Matched", () => {
  it("matches number and name", () => {
    const r = evaluateCheck(
      { nafdacNo: "04-0000", productName: "Paracetamol" },
      [paracetamol],
      ctx
    )
    expect(r.kind).toBe("matched")
    if (r.kind === "matched") expect(r.match.registration).toBe("active")
  })
  it("survives stray spaces, odd dashes and lower case in the number", () => {
    const r = evaluateCheck(
      { nafdacNo: " 04 – 0000 ", productName: "paracetamol" },
      [paracetamol],
      ctx
    )
    expect(r.kind).toBe("matched")
  })
  it("survives a typo in the name", () => {
    const r = evaluateCheck(
      { nafdacNo: "04-0000", productName: "Paracetmol" },
      [paracetamol],
      ctx
    )
    expect(r.kind).toBe("matched")
  })
  it("accepts the maker's brand in front of the name", () => {
    const r = evaluateCheck(
      { nafdacNo: "04-0000", productName: "Emzor Paracetamol" },
      [paracetamol],
      ctx
    )
    expect(r.kind).toBe("matched")
  })

  it("shows only the latest record of a renewed product", () => {
    const old = record({
      productId: "old",
      status: "Expired",
      expiryDate: "2024-01-01",
    })
    const r = evaluateCheck(
      { nafdacNo: "04-0000", productName: "Paracetamol" },
      [old, paracetamol],
      ctx
    )
    expect(r.kind).toBe("matched")
    if (r.kind === "matched") {
      expect(r.match.record.productId).toBe("p1")
      expect(r.sharedWith).toEqual([]) // the old record is not "another product"
    }
  })

  it("picks the right product on a shared number and lists the other one", () => {
    const ibuprofen = record({
      productId: "ibu",
      name: "Ibuprofen 400 mg Tablets",
    })
    const r = evaluateCheck(
      { nafdacNo: "04-0000", productName: "Ibuprofen" },
      [paracetamol, ibuprofen],
      ctx
    )
    expect(r.kind === "matched" && r.match.record.productId).toBe("ibu")
    if (r.kind === "matched")
      expect(r.sharedWith.map((x) => x.productId)).toEqual(["p1"])
  })

  it("matches a name whatever form the user types (tablets vs soft gel)", () => {
    const tabs = record({
      productId: "tabs",
      nafdacNo: "A4-5555",
      name: "Amatem Forte Tablets",
    })
    const r = evaluateCheck(
      { nafdacNo: "A4-5555", productName: "Amatem Forte Softgel" },
      [tabs],
      ctx
    )
    expect(r.kind).toBe("matched")
  })

  it("lists another form on the same number as a shared product", () => {
    const tabs = record({
      productId: "tabs",
      nafdacNo: "A4-5555",
      name: "Amatem Forte Tablets",
    })
    const gels = record({
      productId: "gels",
      nafdacNo: "A4-5555",
      name: "Amatem Forte Soft Gel Capsules",
    })
    const r = evaluateCheck(
      { nafdacNo: "A4-5555", productName: "Amatem Forte" },
      [tabs, gels],
      ctx
    )
    expect(r.kind).toBe("matched")
    if (r.kind === "matched") expect(r.sharedWith).toHaveLength(1)
  })
})

describe("registration state", () => {
  it("treats Ongoing Renewal past expiry as renewal in progress", () => {
    expect(
      registrationState(
        record({ status: "Ongoing Renewal", expiryDate: "2025-03-01" }),
        ctx.today
      )
    ).toBe("renewal_in_progress")
  })
  it("marks a past expiry without renewal as expired", () => {
    expect(
      registrationState(
        record({ status: "Active", expiryDate: "2025-03-01" }),
        ctx.today
      )
    ).toBe("expired")
  })
  it("says unknown when there's no expiry date", () => {
    expect(registrationState(record({ expiryDate: null }), ctx.today)).toBe(
      "unknown"
    )
  })
})

describe("Unmatched", () => {
  it("says when the number isn't in NAFDAC's records", () => {
    expect(
      evaluateCheck(
        { nafdacNo: "B4-9999", productName: "Cough syrup" },
        [paracetamol],
        ctx
      )
    ).toEqual({
      kind: "unmatched",
      reason: "number_not_found",
      nafdacNo: "B4-9999",
    })
  })
  it("catches a borrowed number and says what it really belongs to", () => {
    const r = evaluateCheck(
      { nafdacNo: "04-0001", productName: "Amoxicillin 500 mg" },
      [vitaminC],
      ctx
    )
    expect(r.kind === "unmatched" && r.reason).toBe("number_belongs_to_other")
    if (r.kind === "unmatched" && r.reason === "number_belongs_to_other") {
      expect(r.registeredTo[0].name).toContain("Vitamin C")
    }
  })
  it("flags a product NAFDAC no longer lists", () => {
    const delisted = record({ refreshId: 2 }) // last seen two loads ago
    const r = evaluateCheck(
      { nafdacNo: "04-0000", productName: "Paracetamol" },
      [delisted],
      ctx
    )
    expect(r.kind === "unmatched" && r.reason).toBe("no_longer_listed")
  })
})
