import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

/** Server only. Signed in AND listed in public.admins, or you're sent to sign-in. */
export async function requireAdmin() {
  const supabase = await createClient()

  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) redirect("/admin/sign-in")

  const { data: isAdmin, error } = await supabase.rpc("is_admin")
  if (error || !isAdmin) redirect("/admin/sign-in?denied=1")

  return { supabase, email: (data.claims.email as string | undefined) ?? "" }
}
