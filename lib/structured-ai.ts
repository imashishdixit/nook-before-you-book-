import { z } from "zod";
import { setTimeout as delay } from "node:timers/promises";
import { ProviderError } from "./gemini";

class StructuredFormatError extends ProviderError {
  constructor() {
    super(
      "The AI response could not be validated. No offer assessment was accepted; your input is unchanged.",
    );
  }
}

type Options = {
  maxAttempts?: number;
  onRetry?: (reason: "provider" | "format") => void;
};

export async function generateStructured<T extends z.ZodType>(
  schema: T,
  data: unknown,
  apiKey: string,
  model: string,
  signal: AbortSignal,
  prompt: string,
  maxOutputTokens = 5000,
  options: Options = {},
): Promise<{ value: z.infer<T>; model: string; attempts: number }> {
  // Keep small array bounds in the decoder; larger nested bounds previously exceeded its state budget.
  const providerSchema = JSON.parse(
    JSON.stringify(z.toJSONSchema(schema), (key, value) => {
      if (["minLength", "maxLength"].includes(key)) return undefined;
      if (
        ["minItems", "maxItems"].includes(key) &&
        typeof value === "number" &&
        value > 3
      )
        return undefined;
      return value;
    }),
  );
  const maxAttempts = options.maxAttempts || 1;
  let repairFormat = false;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      let response: Response;
      try {
        response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            signal,
            cache: "no-store",
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text:
                      prompt +
                      (repairFormat
                        ? "\nThe preceding response failed validation. Return only the required JSON fields, every required check, allowed statuses and at most three short verbatim quotes per check. Do not add commentary or invent missing facts."
                        : ""),
                  },
                ],
              },
              contents: [
                { role: "user", parts: [{ text: JSON.stringify(data) }] },
              ],
              generationConfig: {
                temperature: 0,
                seed: 17,
                maxOutputTokens,
                responseMimeType: "application/json",
                responseJsonSchema: providerSchema,
              },
            }),
          },
        );
      } catch {
        throw new ProviderError(
          "The AI connection took too long or failed. Your input is still here; please try later.",
          504,
        );
      }
      if (!response.ok) {
        if (response.status === 429)
          throw new ProviderError(
            "Gemini has reached its quota or rate limit. Please try later or ask the owner to check the quota.",
            429,
          );
        if ([400, 401, 403, 404].includes(response.status))
          throw new ProviderError(
            "Gemini rejected the request. The owner should check the API key and model settings.",
          );
        throw new ProviderError(
          "Gemini is temporarily unavailable. No offer assessment was generated; your input is unchanged.",
          503,
        );
      }
      const payload = await response.json().catch(() => {
        throw new StructuredFormatError();
      });
      const candidate = payload?.candidates?.[0];
      if (candidate?.finishReason !== "STOP")
        throw new ProviderError(
          "The AI did not finish a usable answer. No result was accepted; try a shorter description or try later.",
        );
      const parts = candidate.content?.parts;
      const text = Array.isArray(parts)
        ? parts
            .filter(
              (part: { text?: string; thought?: boolean }) =>
                !part.thought && typeof part.text === "string",
            )
            .map((part: { text: string }) => part.text)
            .join("")
        : "";
      let decoded: unknown;
      try {
        decoded = JSON.parse(text);
      } catch {
        throw new StructuredFormatError();
      }
      const parsed = schema.safeParse(decoded);
      if (!parsed.success) throw new StructuredFormatError();
      return {
        value: parsed.data,
        model:
          typeof payload.modelVersion === "string"
            ? payload.modelVersion
            : model,
        attempts: attempt,
      };
    } catch (error) {
      const retryable =
        error instanceof StructuredFormatError ||
        (error instanceof ProviderError && error.status === 503);
      if (!retryable || attempt === maxAttempts || signal.aborted) throw error;
      repairFormat = error instanceof StructuredFormatError;
      options.onRetry?.(repairFormat ? "format" : "provider");
      try {
        await delay(800 * attempt, undefined, { signal });
      } catch {
        throw new ProviderError(
          "The check was interrupted or timed out. Your input is unchanged.",
          504,
        );
      }
    }
  }
  throw new ProviderError(
    "The check did not complete. Your input is unchanged.",
  );
}
