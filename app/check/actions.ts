"use server"

import { runCheck, type CheckOutcome } from "@/lib/check/run"

export type CheckState =
  | (CheckOutcome & { nafdacNo: string; productName: string; batchNo: string })
  | null

export async function checkAction(
  _prev: CheckState,
  formData: FormData
): Promise<CheckState> {
  const nafdacNo = String(formData.get("nafdacNo") ?? "").slice(0, 40)
  const productName = String(formData.get("productName") ?? "").slice(0, 200)
  const batchNo = String(formData.get("batchNo") ?? "")
    .trim()
    .slice(0, 40)
  const batchUnknown = formData.get("batchUnknown") === "1"

  try {
    const outcome = await runCheck(
      { nafdacNo, productName, batchNo: batchNo || null },
      { method: "typed", batchUnknown }
    )
    return { ...outcome, nafdacNo, productName, batchNo }
  } catch (error) {
    // Never show a crash: show "Unverified, try again" instead.
    console.error("Check action failed", error)
    return {
      result: { kind: "unverified", reason: "system_error" },
      dataUpdatedAt: null,
      batchQuestion: null,
      batchNote: null,
      nafdacNo,
      productName,
      batchNo,
    }
  }
}
