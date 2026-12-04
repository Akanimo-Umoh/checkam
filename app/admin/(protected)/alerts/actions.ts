"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { draftAlertFromNotice } from "@/lib/ai/draft-alert"
import { fetchNotice, NoticeError } from "@/lib/ai/fetch-notice"
import {
  ALERT_FIELDS,
  isNafdacUrl,
  parseAlertForm,
  toAlertRow,
  type AlertErrors,
  type AlertRaw,
} from "@/lib/alerts/form"
import { requireAdmin } from "@/lib/auth/admin"
import { AiError } from "@/lib/ai/groq"

export type SaveState = {
  raw: AlertRaw
  errors?: AlertErrors
  formError?: string
  saved?: boolean
} | null

/** Creates a draft (no id) or saves changes to an existing alert (with id). */
export async function saveAlert(
  _prev: SaveState,
  formData: FormData
): Promise<SaveState> {
  // A server action is a public web address: check every time, not just in the layout.
  const { supabase } = await requireAdmin()

  const raw = Object.fromEntries(
    ALERT_FIELDS.map((f) => [f, String(formData.get(f) ?? "")])
  ) as AlertRaw
  const id = String(formData.get("id") ?? "")

  const parsed = parseAlertForm(raw)
  if (!parsed.ok) return { raw, errors: parsed.errors }
  const row = toAlertRow(parsed.values)

  if (id) {
    const { error } = await supabase.from("alerts").update(row).eq("id", id)
    if (error) return { raw, formError: `Couldn't save: ${error.message}` }
    revalidatePath("/admin/alerts")
    revalidatePath(`/admin/alerts/${id}`)
    return { raw, saved: true }
  }

  const { data, error } = await supabase
    .from("alerts")
    .insert({
      ...row,
      status: "draft",
      ai_drafted: formData.get("aiDrafted") === "1",
    })
    .select("id")
    .single()
  if (error || !data)
    return { raw, formError: `Couldn't save: ${error?.message}` }

  revalidatePath("/admin/alerts")
  redirect(`/admin/alerts/${data.id}?saved=1`)
}

export type DraftState = {
  error?: string
  raw?: AlertRaw
  errors?: AlertErrors
} | null

/** Paste a NAFDAC link -> the AI drafts the alert -> saved as a draft for you to check. */
export async function draftFromLink(
  _prev: DraftState,
  formData: FormData
): Promise<DraftState> {
  const { supabase } = await requireAdmin()
  const url = String(formData.get("url") ?? "").trim()

  if (!isNafdacUrl(url))
    return { error: "Paste a link from nafdac.gov.ng (https)." }
  const href = new URL(url).href

  // Don't draft (or pay for) the same notice twice.
  const { data: existing } = await supabase
    .from("alerts")
    .select("id")
    .eq("source_url", href)
    .maybeSingle()
  if (existing) redirect(`/admin/alerts/${existing.id}?exists=1`)

  let raw: AlertRaw
  try {
    const notice = await fetchNotice(href)
    raw = await draftAlertFromNotice(notice)
  } catch (error) {
    if (error instanceof NoticeError) return { error: error.message }
    if (error instanceof AiError && error.message === "rate_limited") {
      return {
        error:
          "The AI's free limit is used up for the moment. Try again in a minute, or use “Fill in myself”.",
      }
    }
    console.error("Admin: AI draft failed", error)
    return {
      error:
        "The AI couldn't draft this one right now. Use “Fill in myself”. It takes a few minutes.",
    }
  }

  // The AI missed something required: show its draft in the form to finish by hand.
  const parsed = parseAlertForm(raw)
  if (!parsed.ok) return { raw, errors: parsed.errors }

  const { data, error } = await supabase
    .from("alerts")
    .insert({ ...toAlertRow(parsed.values), status: "draft", ai_drafted: true })
    .select("id")
    .single()
  if (error || !data)
    return { raw, error: `Couldn't save the draft: ${error?.message}` }

  revalidatePath("/admin/alerts")
  redirect(`/admin/alerts/${data.id}?ai=1`)
}

type NextStatus = "published" | "withdrawn" | "draft"

/** Publish (needs the confirm tick), withdraw, or move back to draft. */
export async function setAlertStatus(
  id: string,
  next: NextStatus,
  formData: FormData
) {
  const { supabase } = await requireAdmin()

  if (next === "published" && formData.get("confirm") !== "on") {
    redirect(`/admin/alerts/${id}?confirm=1`)
  }

  const { error } = await supabase
    .from("alerts")
    .update({ status: next })
    .eq("id", id)
  if (error) console.error("Admin: status change failed", error.message)

  revalidatePath("/admin/alerts")
  revalidatePath(`/admin/alerts/${id}`)
  redirect(`/admin/alerts/${id}`)
}
