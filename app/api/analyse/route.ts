import { analyseSources, ProviderError } from "@/lib/gemini";
import { requestSchema } from "@/lib/research";

export const runtime = "nodejs";
export const maxDuration = 120;
const MAX_BODY_BYTES = 200000;
const response = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey)
    return response(
      {
        error:
          "Gemini is not configured yet. Add GEMINI_API_KEY to .env.local or Vercel Environment Variables and restart/redeploy.",
      },
      503,
    );
  if (!request.headers.get("content-type")?.includes("application/json"))
    return response({ error: "Send application/json." }, 415);
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES)
    return response(
      { error: "Upload is too large. Use a smaller batch." },
      413,
    );
  try {
    const reader = request.body?.getReader();
    if (!reader) return response({ error: "Missing request body." }, 400);
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return response(
          { error: "Upload is too large. Use a smaller batch." },
          413,
        );
      }
      chunks.push(value);
    }
    const parsed = requestSchema.safeParse(
      JSON.parse(Buffer.concat(chunks).toString("utf8")),
    );
    if (!parsed.success)
      return response(
        { error: parsed.error.issues.map((issue) => issue.message).join(" ") },
        400,
      );
    return response(
      await analyseSources(
        parsed.data.sources,
        apiKey,
        process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
      ),
    );
  } catch (error) {
    if (error instanceof SyntaxError)
      return response({ error: "Invalid JSON body." }, 400);
    if (error instanceof ProviderError)
      return response({ error: error.message }, error.status);
    return response(
      { error: "Analysis failed unexpectedly. No result was saved." },
      500,
    );
  }
}
