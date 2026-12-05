import type { AlertCheck, AlertRecord } from "@/lib/alerts/types"
import type { BatchNote, CheckResult } from "./types"

export interface Combined {
  result: CheckResult
  /** Alerts name batches and we don't know the user's: ask before showing a result. */
  batchQuestion: AlertRecord[] | null
  /** Alerts on other batches: shown under the normal result. */
  batchNote: BatchNote | null
  /** Alerts about a similarly named product that isn't the user's: gentle note. */
  lookalikes: AlertRecord[]
}

/** Official alerts come first. The registration result only shows when no alert covers the pack. */
export function combineWithAlerts(
  registration: CheckResult,
  alerts: AlertCheck,
  options: { batchUnknown: boolean }
): Combined {
  const plain = (over: Partial<Combined> = {}): Combined => ({
    result: registration,
    batchQuestion: null,
    batchNote: null,
    lookalikes: [],
    ...over,
  })

  switch (alerts.kind) {
    case "alert": {
      // An "unregistered" alert found only by NAME doesn't fit a pack whose number and
      // name match a registered product: that pack is a registered look-alike.
      // Never for "falsified": fakes copy real numbers on purpose.
      if (
        alerts.alert.kind === "unregistered" &&
        alerts.via === "name" &&
        registration.kind === "matched"
      ) {
        return plain({ lookalikes: [alerts.alert] })
      }
      return plain({
        result: {
          kind: "alert",
          alert: alerts.alert,
          scope: alerts.scope,
          record:
            registration.kind === "matched" ? registration.match.record : null,
        },
      })
    }

    case "needs_batch":
      // The user said they can't find the batch: show the result and warn about the batches.
      return options.batchUnknown
        ? plain({ batchNote: { alerts: alerts.alerts, batchKnown: false } })
        : plain({ batchQuestion: alerts.alerts })

    case "batch_not_listed":
      return plain({ batchNote: { alerts: alerts.alerts, batchKnown: true } })

    case "lookalike":
      return plain({ lookalikes: alerts.alerts })

    default:
      return plain()
  }
}
