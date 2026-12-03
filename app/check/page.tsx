import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { CheckForm } from "@/components/check/check-form"
import { LanguageToggle } from "@/components/language-toggle"

export default async function CheckPage() {
  const t = await getTranslations("check")

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col gap-6 px-5 pt-4 pb-10">
      <header className="flex h-11 items-center justify-between">
        <Link href="/" className="font-heading text-display-sm">
          CheckAm <span className="text-brand">NG</span>
        </Link>
        <LanguageToggle />
      </header>

      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-display-lg">{t("title")}</h1>
        <p className="text-body-sm text-muted-foreground">{t("intro")}</p>
      </div>

      <CheckForm />
    </main>
  )
}
