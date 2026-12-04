import { describe, expect, it } from "vitest"
import { noticeText, noticeTitle } from "./notice-text"

const html = `<html><head><title>Public Alert No. 1/2026 – Test &amp; Co – NAFDAC</title>
<script>var tracking = 1</script></head><body>
<nav>Menu Contact Us</nav>
<h1>Public Alert No. 1/2026 – Test &amp; Co</h1>
<p>Also in Recalls and Safety Alerts</p>
<p>Released: June 18, 2026</p>
<p>Batch Number: AB123</p>
<p>Was this helpful?</p>
<footer>NAFDAC Corporate Headquarters</footer></body></html>`

describe("notice text", () => {
  it("reads the heading without the site name", () => {
    expect(noticeTitle(html)).toBe("Public Alert No. 1/2026 – Test & Co")
  })
  it("keeps the notice body from Released: to the end of the notice", () => {
    const text = noticeText(html)
    expect(text.startsWith("Released: June 18, 2026")).toBe(true)
    expect(text).toContain("Batch Number: AB123")
    expect(text).not.toContain("Was this helpful")
  })
  it("drops scripts and menus", () => {
    const text = noticeText(html)
    expect(text).not.toContain("tracking")
    expect(text).not.toContain("Menu")
  })
})
