const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

export const AI_MODEL = process.env.GROQ_MODEL ?? "openai/gpt-oss-120b"

/** An AI problem. message "rate_limited" means the free limit is used up for now. */
export class AiError extends Error {}

interface JsonRequest {
  system: string
  user: string
  schemaName: string
  schema: Record<string, unknown>
  maxTokens?: number
}

/**
 * Server only. Asks Groq for JSON that MUST match `schema` (strict structured outputs).
 * Every AI call in the app goes through lib/ai, so changing provider touches this folder only.
 */
export async function groqJson(
  req: JsonRequest
): Promise<Record<string, unknown>> {
  const key = process.env.GROQ_API_KEY
  if (!key) throw new AiError("GROQ_API_KEY is not set")

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(30_000),
    body: JSON.stringify({
      model: AI_MODEL,
      temperature: 0, // copying, not creative writing
      max_completion_tokens: req.maxTokens ?? 4096,
      messages: [
        { role: "system", content: req.system },
        { role: "user", content: req.user },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: req.schemaName, strict: true, schema: req.schema },
      },
    }),
  })

  if (response.status === 429) throw new AiError("rate_limited")
  if (!response.ok) {
    throw new AiError(
      `Groq answered ${response.status}: ${(await response.text()).slice(0, 300)}`
    )
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string | null } }[]
  }
  const content = data.choices?.[0]?.message?.content
  if (!content) throw new AiError("Groq returned no content")

  return JSON.parse(content) as Record<string, unknown>
}
