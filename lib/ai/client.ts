import Anthropic from "@anthropic-ai/sdk"

export const AI_MODEL = process.env.ANTHROPIC_MODEL ?? "claude-haiku-5-5"

let client: Anthropic | null = null

/** Server only. Reads ANTHROPIC_API_KEY from the environment. */
export function anthropic(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not set")
  }
  client ??= new Anthropic()
  return client
}
