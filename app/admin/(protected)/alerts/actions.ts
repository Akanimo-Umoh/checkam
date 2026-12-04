"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { requireAdmin } from "@/lib/auth/admin"
import {
  ALERT_FIELDS,
  parseAlertForm,
  toAlertRow,
  type AlertErrors,
  type AlertRaw,
} from "@/lib/alerts/form"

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
    .insert({ ...row, status: "draft" })
    .select("id")
    .single()
  if (error || !data)
    return { raw, formError: `Couldn't save: ${error?.message}` }

  revalidatePath("/admin/alerts")
  redirect(`/admin/alerts/${data.id}?saved=1`)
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
