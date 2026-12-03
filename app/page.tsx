import { redirect } from "next/navigation"

// Until the real home screen exists, send everyone to the check.
export default function Page() {
  redirect("/check")
}
