import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { buttonVariants } from "@/components/ui/button"
import { LanguageToggle } from "@/components/language-toggle"

// Next shows this for any URL that doesn't exist (and for notFound() calls).
export default async function NotFound() {
  const t = await getTranslations("notFound")

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col gap-8 px-5 pt-4 pb-10">
      <header className="flex h-11 items-center justify-between">
        <Link href="/" className="font-heading text-display-sm">
          CheckAm <span className="text-brand">NG</span>
        </Link>
        <LanguageToggle />
      </header>

      <div className="flex h-72 items-center justify-center rounded-3xl bg-muted">
        <LostPage />
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-overline text-muted-foreground uppercase">404</p>
        <h1 className="font-heading text-display-lg">{t("title")}</h1>
        <p className="text-body text-ink-2">{t("body")}</p>
      </div>

      <Link href="/check" className={buttonVariants()}>
        {t("home")}
      </Link>
    </main>
  )
}

/** A pack in the scan frame, with a question mark where the details should be. */
function LostPage() {
  return (
    <svg width="240" height="220" viewBox="0 0 240 220" aria-hidden="true">
      {/* scan brackets */}
      <path
        d="M28 28h26M28 28v26M212 28h-26M212 28v26M28 192h26M28 192v-26M212 192h-26M212 192v-26"
        className="stroke-brand"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {/* the pack */}
      <rect
        x="62"
        y="46"
        width="116"
        height="128"
        rx="14"
        className="fill-card stroke-foreground"
        strokeWidth="2"
      />
      <rect
        x="62"
        y="46"
        width="116"
        height="30"
        rx="14"
        className="fill-foreground"
      />
      <rect x="62" y="62" width="116" height="14" className="fill-foreground" />
      {/* blank label lines */}
      <rect x="80" y="92" width="64" height="8" rx="4" className="fill-input" />
      <rect
        x="80"
        y="108"
        width="44"
        height="6"
        rx="3"
        className="fill-input"
      />
      {/* question mark */}
      <path
        d="M110 136a10 10 0 1 1 14 9c-3 1.5-4 3.5-4 6.5"
        className="stroke-brand"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="120" cy="161" r="2.6" className="fill-brand" />
    </svg>
  )
}
