import { describe, expect, it } from "vitest"
import { toRaw } from "./draft-alert"

describe("toRaw", () => {
  it("keeps only text, lists one per line, and always uses the pasted link", () => {
    const raw = toRaw(
      {
        kind: "recall",
        title: " Test notice ",
        batch_numbers: ["AB123", 42, " CD456 "],
        source_url: "https://evil.example/x", // ignored: not ours to change
      },
      "https://nafdac.gov.ng/test"
    )
    expect(raw.title).toBe("Test notice")
    expect(raw.batchNumbers).toBe("AB123\nCD456")
    expect(raw.sourceUrl).toBe("https://nafdac.gov.ng/test")
    expect(raw.summary).toBe("")
  })
})
