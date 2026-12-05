import { normaliseNafdac } from "@/lib/nafdac/normalise"
import { meaningfulTokens } from "./names"

export type InputProblems = {
  nafdacNo?: "missing_number"
  productName?: "missing_name" | "name_too_vague"
}

/**
 * The same typing rules evaluateCheck applies on the server, so the browser can
 * catch them instantly. Unlike the server, it reports both fields at once.
 */
export function inputProblems(
  nafdacNo: string,
  productName: string
): InputProblems {
  const problems: InputProblems = {}
  if (!normaliseNafdac(nafdacNo)) problems.nafdacNo = "missing_number"
  if (!productName.trim()) problems.productName = "missing_name"
  else if (meaningfulTokens(productName).length === 0)
    problems.productName = "name_too_vague"
  return problems
}
