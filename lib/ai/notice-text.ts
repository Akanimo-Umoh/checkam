import { decodeEntities } from "@/lib/nafdac/normalise"

const MAX_CHARS = 12_000

function clean(value: string): string {
  return decodeEntities(value.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim()
}

/** The notice's heading, without the " – NAFDAC" site suffix. */
export function noticeTitle(html: string): string {
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]
  const title = h1 ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ""
  return clean(title).replace(/\s+[–-]\s+NAFDAC$/, "")
}

/** The notice body as plain text: no scripts, menus or footer. */
export function noticeText(html: string): string {
  let text = html
    .replace(
      /<(script|style|noscript|svg|nav|header|footer|form)\b[\s\S]*?<\/\1>/gi,
      " "
    )
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")

  text = decodeEntities(text)
    .replace(/[ \t\f\v\u00a0]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim()

  // NAFDAC notices run from "Released: <date>" to "Was this helpful?".
  const start = text.search(/Released:/i)
  if (start > 0) text = text.slice(start)
  const end = text.search(/Was this helpful\?/i)
  if (end > 0) text = text.slice(0, end)

  return text.slice(0, MAX_CHARS).trim()
}
