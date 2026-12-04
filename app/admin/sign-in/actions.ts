"use server"

import { headers } from "next/headers"
import { createClient } from "@/lib/supabase/server"

export type SendState = {
  email: string
  sent: boolean
  error: string | null
} | null

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function sendLink(
  _prev: SendState,
  formData: FormData
): Promise<SendState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
  if (!EMAIL.test(email)) {
    return { email, sent: false, error: "Type a valid email address." }
  }

  // The site the request came from: localhost while developing, the live site after deploy.
  const origin =
    (await headers()).get("origin") ?? "https://checkam-azure.vercel.app"

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false, // this page never creates accounts
      emailRedirectTo: `${origin}/admin/auth/callback`,
    },
  })

  if (error?.status === 429) {
    return {
      email,
      sent: false,
      error: "Too many emails sent. Wait a few minutes and try again.",
    }
  }
  if (error) console.error("Admin sign-in: send link", error.message)

  // Same reply whether or not the email is an admin, so nobody can use this page
  // to find out which emails are admins.
  return { email, sent: true, error: null }
}
