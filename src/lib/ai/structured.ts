import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { AnalysisUnavailableError, MODEL } from "./compare";

export type ImageInput = { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string };

/** One Claude call that must return JSON matching `schema`. Same settings and errors as the photo check. */
export async function readStructured<T extends z.ZodType>(args: {
  system: string;
  content: Anthropic.Beta.BetaContentBlockParam[];
  schema: T;
  effort?: "low" | "medium" | "high";
}): Promise<z.infer<T>> {
  if (!process.env.ANTHROPIC_API_KEY) throw new AnalysisUnavailableError("ANTHROPIC_API_KEY is not set on the server.");
  const client = new Anthropic();
  let response;
  try {
    response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      output_config: { effort: args.effort ?? "medium", format: betaZodOutputFormat(args.schema) },
      system: args.system,
      messages: [{ role: "user", content: args.content }],
    });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) throw new AnalysisUnavailableError("The analysis service is busy. Try again in a minute.");
    if (err instanceof Anthropic.APIConnectionError) throw new AnalysisUnavailableError("Couldn't reach the analysis service.");
    if (err instanceof Anthropic.APIError) throw new AnalysisUnavailableError(`Analysis service error (${err.status ?? "unknown"}).`);
    throw err;
  }
  if (response.stop_reason === "refusal" || !response.parsed_output) throw new AnalysisUnavailableError("The analysis didn't return a usable answer.");
  return response.parsed_output as z.infer<T>;
}

export const imageBlock = (p: ImageInput): Anthropic.Beta.BetaContentBlockParam => ({
  type: "image",
  source: { type: "base64", media_type: p.mediaType, data: p.data },
});
