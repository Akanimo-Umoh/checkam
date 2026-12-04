"use client"

import { useActionState } from "react"
import { useTranslations } from "next-intl"
import { checkAction, type CheckState } from "@/app/check/actions"
import { Button } from "@/components/ui/button"
import { ResultCard } from "./result-card"

type InputProblem = "missing_number" | "missing_name" | "name_too_vague"

/** Typing problems belong under a field, not on a result card. */
function inputProblem(state: CheckState): InputProblem | null {
  if (!state) return null
  const r = state.result
  if (r.kind !== "unverified" || r.reason === "system_error") return null
  return r.reason
}

const fieldClass =
  "h-13 w-full rounded-md border-[1.5px] border-input bg-card px-4 text-body text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none aria-invalid:border-destructive"

export function CheckForm() {
  const t = useTranslations("check")
  const [state, formAction, pending] = useActionState<CheckState, FormData>(
    checkAction,
    null
  )

  const problem = inputProblem(state)
  const numberError = problem === "missing_number" ? problem : null
  const nameError =
    problem === "missing_name" || problem === "name_too_vague" ? problem : null
  const askBatch = Boolean(state?.batchQuestion)
  const showBatch = askBatch || Boolean(state?.batchNo)

  return (
    <div className="flex flex-col gap-6">
      <form action={formAction} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="nafdacNo" className="text-label-sm">
            {t("numberLabel")}
          </label>
          <input
            id="nafdacNo"
            name="nafdacNo"
            defaultValue={state?.nafdacNo ?? ""}
            placeholder={t("numberPlaceholder")}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={numberError ? true : undefined}
            aria-describedby={numberError ? "nafdacNo-error" : undefined}
            className={fieldClass}
          />
          {numberError && (
            <p id="nafdacNo-error" className="text-meta text-destructive">
              {t(`errors.${numberError}`)}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="productName" className="text-label-sm">
            {t("nameLabel")}
          </label>
          <input
            id="productName"
            name="productName"
            defaultValue={state?.productName ?? ""}
            placeholder={t("namePlaceholder")}
            autoComplete="off"
            aria-invalid={nameError ? true : undefined}
            aria-describedby={
              nameError ? "productName-error" : "productName-hint"
            }
            className={fieldClass}
          />
          {nameError ? (
            <p id="productName-error" className="text-meta text-destructive">
              {t(`errors.${nameError}`)}
            </p>
          ) : (
            <p
              id="productName-hint"
              className="text-meta text-muted-foreground"
            >
              {t("nameHint")}
            </p>
          )}
        </div>

        {showBatch && (
          <div
            className={
              askBatch
                ? "flex flex-col gap-3 rounded-2xl bg-alert-soft p-4"
                : "flex flex-col gap-2"
            }
          >
            {askBatch && (
              <div className="flex flex-col gap-1">
                <p className="text-title">{t("batchQuestion.title")}</p>
                <p className="text-body-sm text-ink-2">
                  {t("batchQuestion.body")}
                </p>
              </div>
            )}
            <label htmlFor="batchNo" className="text-label-sm">
              {t("batchQuestion.label")}
            </label>
            <input
              id="batchNo"
              name="batchNo"
              defaultValue={state?.batchNo ?? ""}
              placeholder={t("batchQuestion.placeholder")}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              autoFocus={askBatch}
              aria-describedby="batchNo-hint"
              className={fieldClass}
            />
            <p id="batchNo-hint" className="text-meta text-muted-foreground">
              {t("batchQuestion.hint")}
            </p>
          </div>
        )}

        <Button type="submit" disabled={pending}>
          {pending
            ? t("checking")
            : askBatch
              ? t("batchQuestion.submit")
              : t("submit")}
        </Button>

        {askBatch && (
          <Button
            type="submit"
            name="batchUnknown"
            value="1"
            variant="ghost"
            disabled={pending}
          >
            {t("batchQuestion.unknown")}
          </Button>
        )}
      </form>

      <div aria-live="polite">
        {state && !problem && !askBatch && <ResultCard state={state} />}
      </div>
    </div>
  )
}
