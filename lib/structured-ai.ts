import { z } from "zod";
import { ProviderError } from "./gemini";

export async function generateStructured<T extends z.ZodType>(
  schema: T,
  data: unknown,
  apiKey: string,
  model: string,
  signal: AbortSignal,
  prompt: string,
  maxOutputTokens = 5000,
): Promise<{ value: z.infer<T>; model: string }> {
  // Provider decoder bounds can explode in nested schemas; runtime Zod checks retain all limits.
  const providerSchema = JSON.parse(
    JSON.stringify(z.toJSONSchema(schema), (key, value) =>
      ["minLength", "maxLength", "minItems", "maxItems"].includes(key)
        ? undefined
        : value,
    ),
  );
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
          systemInstruction: { parts: [{ text: prompt }] },
          contents: [{ role: "user", parts: [{ text: JSON.stringify(data) }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens,
            responseMimeType: "application/json",
            responseJsonSchema: providerSchema,
          },
        }),
      },
    );
  } catch {
    throw new ProviderError(
      "The AI connection took too long. Your input is still here; try again later.",
      504,
    );
  }
  if (!response.ok) {
    if (response.status === 429)
      throw new ProviderError(
        "Gemini has reached its quota or rate limit. Please try later or ask the project owner to check the quota.",
        429,
      );
    if ([400, 401, 403, 404].includes(response.status))
      throw new ProviderError(
        "Gemini rejected the request. The project owner should check the API key and model settings.",
      );
    throw new ProviderError(
      "Gemini is temporarily unavailable. No result was generated.",
      503,
    );
  }
  const payload = await response.json().catch(() => {
    throw new ProviderError(
      "Gemini returned an unreadable response. No result was accepted.",
    );
  });
  const candidate = payload?.candidates?.[0];
  if (candidate?.finishReason !== "STOP")
    throw new ProviderError(
      "The AI did not finish a usable response. Please shorten the text or try again later.",
    );
  const text = candidate.content?.parts
    ?.filter(
      (part: { text?: string; thought?: boolean }) =>
        !part.thought && typeof part.text === "string",
    )
    .map((part: { text: string }) => part.text)
    .join("");
  try {
    return {
      value: schema.parse(JSON.parse(text)),
      model:
        typeof payload.modelVersion === "string" ? payload.modelVersion : model,
    };
  } catch {
    throw new ProviderError(
      "The AI returned an invalid format. No result was accepted; your input has not been changed.",
    );
  }
}
