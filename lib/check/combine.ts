import type { AlertCheck, AlertRecord } from "@/lib/alerts/types"
import type { BatchNote, CheckResult } from "./types"

export interface Combined {
  result: CheckResult
  /** Alerts name batches and we don't know the user's: ask before showing a result. */
  batchQuestion: AlertRecord[] | null
  /** Alerts on other batches: shown under the normal result. */
  batchNote: BatchNote | null
}

/** Official alerts come first. The registration result only shows when no alert covers the pack. */
export function combineWithAlerts(
  registration: CheckResult,
  alerts: AlertCheck,
  options: { batchUnknown: boolean }
): Combined {
  switch (alerts.kind) {
    case "alert":
      return {
        result: {
          kind: "alert",
          alert: alerts.alert,
          scope: alerts.scope,
          record:
            registration.kind === "matched" ? registration.match.record : null,
        },
        batchQuestion: null,
        batchNote: null,
      }

    case "needs_batch":
      // The user said they can't find the batch: show the result and warn about the batches.
      if (options.batchUnknown) {
        return {
          result: registration,
          batchQuestion: null,
          batchNote: { alerts: alerts.alerts, batchKnown: false },
        }
      }
      return {
        result: registration,
        batchQuestion: alerts.alerts,
        batchNote: null,
      }

    case "batch_not_listed":
      return {
        result: registration,
        batchQuestion: null,
        batchNote: { alerts: alerts.alerts, batchKnown: true },
      }

    default:
      return { result: registration, batchQuestion: null, batchNote: null }
  }
}
