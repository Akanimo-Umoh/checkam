"use client"

import Link from "next/link"
import { Dialog } from "@base-ui/react/dialog"
import { useTranslations } from "next-intl"
import { buttonVariants } from "@/components/ui/button"
import type { MedicineRecord } from "@/lib/check/types"

interface SharedSheetProps {
  number: string
  others: MedicineRecord[]
  signedIn: boolean
}

export function SharedSheet({ number, others, signedIn }: SharedSheetProps) {
  const t = useTranslations("result.shared")

  return (
    <Dialog.Root>
      <Dialog.Trigger className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3 text-left text-label-sm text-foreground">
        <span>{t("row", { count: others.length })}</span>
        <span className="text-brand">{t("open")}</span>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/45" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 mx-auto flex max-h-[85svh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-3xl bg-card p-6 pb-8 text-card-foreground">
          <div
            aria-hidden="true"
            className="mx-auto h-1.5 w-10 rounded-full bg-input"
          />

          <Dialog.Title className="font-heading text-display-sm">
            {t("title", { number })}
          </Dialog.Title>

          {signedIn ? (
            <ul className="flex flex-col divide-y divide-border">
              {others.map((r) => (
                <li key={r.productId} className="flex flex-col gap-1 py-3">
                  <span className="text-label">{r.name}</span>
                  <span className="text-meta text-muted-foreground">
                    {[r.form, r.strength, r.maker].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <Dialog.Description className="text-body-sm text-ink-2">
                {t("guestBody")}
              </Dialog.Description>
              <Link href="/sign-in" className={buttonVariants()}>
                {t("guestButton")}
              </Link>
            </>
          )}

          <Dialog.Close className={buttonVariants({ variant: "ghost" })}>
            {t("close")}
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
