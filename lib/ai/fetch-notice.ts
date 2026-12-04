import { isNafdacUrl } from "@/lib/alerts/form"
import { noticeText, noticeTitle } from "./notice-text"

/** A problem we can explain to the admin in plain words. */
export class NoticeError extends Error {}

export interface Notice {
  url: string
  title: string
  text: string
}

/** Server only. Downloads a NAFDAC notice page and returns its text. */
export async function fetchNotice(url: string): Promise<Notice> {
  if (!isNafdacUrl(url))
    throw new NoticeError("Paste a link from nafdac.gov.ng (https).")

  let response: Response
  try {
    response = await fetch(url, {
      headers: {
        "User-Agent": "CheckAmNG/1.0 (+https://checkam-azure.vercel.app)",
      },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    })
  } catch {
    throw new NoticeError(
      "NAFDAC's site didn't answer in time. Try again, or fill in the alert yourself."
    )
  }

  // A redirect must not take us off NAFDAC's site.
  if (!isNafdacUrl(response.url)) {
    throw new NoticeError("That link leads away from nafdac.gov.ng.")
  }
  if (!response.ok) {
    throw new NoticeError(
      `NAFDAC's site answered ${response.status}. Try again, or fill in the alert yourself.`
    )
  }

  const html = (await response.text()).slice(0, 2_000_000)
  const text = noticeText(html)
  if (text.length < 80) {
    throw new NoticeError(
      "Couldn't find the notice text on that page. Fill in the alert yourself."
    )
  }

  return { url, title: noticeTitle(html), text }
}
