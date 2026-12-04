"use server"

import { looksLikeBatch } from "@/lib/alerts/match"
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
  const typedBatch = String(formData.get("batchNo") ?? "")
    .trim()
    .slice(0, 40)

  // Text that isn't a batch number ("I can't find it") counts the same as
  // pressing "I can't find the batch number": we never treat it as a batch.
  const batchUnknown =
    formData.get("batchUnknown") === "1" ||
    (typedBatch !== "" && !looksLikeBatch(typedBatch))
  const batchNo = batchUnknown ? "" : typedBatch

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
      lookalikes: [],
      nafdacNo,
      productName,
      batchNo,
    }
  }
}
