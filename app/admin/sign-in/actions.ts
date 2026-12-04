"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export type SendState = {
  email: string
  sent: boolean
  error: string | null
} | null
export type VerifyState = { error: string } | null

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function sendCode(
  _prev: SendState,
  formData: FormData
): Promise<SendState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
  if (!EMAIL.test(email)) {
    return { email, sent: false, error: "Type a valid email address." }
  }

  const supabase = await createClient()
  // shouldCreateUser: false = this page never creates accounts.
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  })

  if (error?.status === 429) {
    return {
      email,
      sent: false,
      error: "Too many codes sent. Wait a few minutes and try again.",
    }
  }
  if (error) console.error("Admin sign-in: send code", error.message)

  // Same reply whether or not the email is an admin, so nobody can use this page
  // to find out which emails are admins.
  return { email, sent: true, error: null }
}

export async function verifyCode(
  _prev: VerifyState,
  formData: FormData
): Promise<VerifyState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
  const token = String(formData.get("code") ?? "").replace(/\s/g, "")

  const supabase = await createClient()
  const { error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "email",
  })
  if (error)
    return { error: "That code didn't work. Check it, or send a new one." }

  redirect("/admin")
}
