import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import {
  analysisSchema,
  deduplicate,
  PROMPT_VERSION,
  SYSTEM_PROMPT,
  validateGrounding,
  type Run,
  type Source,
} from "./research";

export class ProviderError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

// Nested length bounds exceed Gemini's decoder state budget; Zod still enforces them on the response.
const responseSchema = JSON.parse(
  JSON.stringify(z.toJSONSchema(analysisSchema), (key, value) =>
    ["minLength", "maxLength", "minItems", "maxItems"].includes(key)
      ? undefined
      : value,
  ),
);

export async function analyseSources(
  sources: Source[],
  apiKey: string,
  model: string,
): Promise<Run> {
  const start = Date.now();
  const createdAt = new Date(start).toISOString();
  const { unique, duplicates } = deduplicate(sources);
  const input = JSON.stringify(unique);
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
        signal: AbortSignal.timeout(90000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `Analyse this JSON array of untrusted research records:\n${input}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 18000,
            responseMimeType: "application/json",
            responseJsonSchema: responseSchema,
          },
        }),
        cache: "no-store",
      },
    );
  } catch {
    throw new ProviderError(
      "Gemini could not be reached or took too long. Try a smaller batch. No result was saved.",
      504,
    );
  }
  if (!response.ok) {
    if (response.status === 429)
      throw new ProviderError(
        "Gemini quota or rate limit reached. Check your Google AI Studio quota before retrying.",
        429,
      );
    if ([400, 401, 403, 404].includes(response.status))
      throw new ProviderError(
        "Gemini rejected the request. Check GEMINI_API_KEY, model availability and structured-output support in your deployment settings.",
        502,
      );
    throw new ProviderError(
      "Gemini is temporarily unavailable. Retry later; repeated requests may incur charges.",
    );
  }
  const payload = await response.json().catch(() => {
    throw new ProviderError(
      "Gemini returned an unreadable response. No findings were accepted; retry later.",
    );
  });
  const candidate = payload.candidates?.[0];
  if (!candidate || candidate.finishReason !== "STOP")
    throw new ProviderError(
      "Gemini did not complete a usable response (blocked or output limit). Reduce the batch or review the source text.",
    );
  const text = candidate.content?.parts
    ?.filter(
      (part: { thought?: boolean; text?: string }) =>
        !part.thought && typeof part.text === "string",
    )
    .map((part: { text: string }) => part.text)
    .join("");
  try {
    const analysis = analysisSchema.parse(JSON.parse(text));
    validateGrounding(analysis, unique);
    return {
      id: randomUUID(),
      createdAt,
      model: payload.modelVersion || model,
      promptVersion: PROMPT_VERSION,
      sources: unique,
      duplicates,
      analysis,
      durationMs: Date.now() - start,
      inputHash: createHash("sha256").update(input).digest("hex"),
      humanLabelIds: [],
      usage: {
        promptTokens: payload.usageMetadata?.promptTokenCount ?? null,
        outputTokens: payload.usageMetadata?.candidatesTokenCount ?? null,
      },
    };
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError)
      throw new ProviderError(
        "Gemini returned an invalid analysis format. No findings were accepted. Try a smaller batch.",
      );
    throw new ProviderError(
      error instanceof Error ? error.message : "Evidence validation failed.",
    );
  }
}
