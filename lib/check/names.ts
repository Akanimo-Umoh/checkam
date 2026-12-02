// Words that describe the form or dose, not which medicine it is.
const GENERIC_WORDS = new Set([
  "tablet",
  "tablets",
  "tab",
  "tabs",
  "caplet",
  "caplets",
  "capsule",
  "capsules",
  "cap",
  "caps",
  "syrup",
  "suspension",
  "susp",
  "solution",
  "elixir",
  "drops",
  "injection",
  "inj",
  "infusion",
  "cream",
  "ointment",
  "gel",
  "lotion",
  "oral",
  "film",
  "coated",
  "dispersible",
  "chewable",
  "bp",
  "usp",
  "mg",
  "mcg",
  "ml",
  "iu",
  "and",
  "for",
  "the",
  "with",
  "softgel",
  "softgels",
  "gelcap",
  "gelcaps",
])

/** "Paracetamol 500mg Tablets B.P." -> ["paracetamol", "500", "mg", "tablets", "b", "p"] */
export function nameTokens(text: string): string[] {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // drop accents
    .toLowerCase()
    .replace(/soft\s*-?\s*gel/g, "softgel") // "soft gel", "soft-gel" -> one word
    .replace(/(\d)([a-z])/g, "$1 $2") // "500mg" -> "500 mg"
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
}

/** The words that identify the medicine: 3+ letters, not a number, not generic. */
export function meaningfulTokens(text: string): string[] {
  return nameTokens(text).filter(
    (t) => t.length >= 3 && !/^\d+$/.test(t) && !GENERIC_WORDS.has(t)
  )
}

/** How many single-letter edits turn a into b (Levenshtein distance). */
export function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let diagonal = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const above = prev[j]
      prev[j] = Math.min(
        prev[j] + 1, // delete
        prev[j - 1] + 1, // insert
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1) // replace
      )
      diagonal = above
    }
  }
  return prev[b.length]
}

/** Typos allowed for a word of this length: short words must be exact. */
function allowedTypos(length: number): number {
  if (length <= 4) return 0
  if (length <= 7) return 1
  return 2
}

export function tokensMatch(a: string, b: string): boolean {
  if (a === b) return true
  const allowed = allowedTypos(Math.min(a.length, b.length))
  return (
    allowed > 0 &&
    Math.abs(a.length - b.length) <= allowed &&
    editDistance(a, b) <= allowed
  )
}

/** Share of the user's meaningful words found in the record's name (0 to 1). */
export function nameScore(userName: string, recordName: string): number {
  const userWords = meaningfulTokens(userName)
  if (userWords.length === 0) return 0
  const recordWords = nameTokens(recordName)
  const found = userWords.filter((u) =>
    recordWords.some((r) => tokensMatch(u, r))
  )
  return found.length / userWords.length
}

/** At least half of the user's words must match. */
export const NAME_MATCH_THRESHOLD = 0.5

/** Same product name, ignoring case, spacing and punctuation. */
export function sameProductName(a: string, b: string): boolean {
  return nameTokens(a).join(" ") === nameTokens(b).join(" ")
}
