import { guideInputSchema, needsSafetyStop } from "@/lib/home-guide";
import { runHomeAgent, safetyDecision } from "@/lib/home-agent";
import { ProviderError } from "@/lib/gemini";
import { readRequestJson, RequestError } from "@/lib/server-request";

export const runtime = "nodejs";
export const maxDuration = 90;

const response = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  try {
    const parsed = guideInputSchema.safeParse(
      await readRequestJson(request, 8000),
    );
    if (!parsed.success)
      return response(
        {
          error:
            "Complete the description, all context questions and the consent checkbox before continuing.",
        },
        400,
      );
    const input = parsed.data;
    if (needsSafetyStop(input)) return response(safetyDecision(input));
    if (
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(?:\+?\d[\s()-]*){10,}/i.test(
        input.description,
      )
    )
      return response(
        {
          error:
            "Please remove email addresses, phone numbers and other personal details from your description.",
        },
        400,
      );
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key)
      return response(
        {
          error:
            "The AI service is not connected yet. The project owner needs to add GEMINI_API_KEY and restart or redeploy.",
        },
        503,
      );
    return response(
      await runHomeAgent(
        input,
        key,
        process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
      ),
    );
  } catch (error) {
    if (error instanceof RequestError || error instanceof ProviderError)
      return response({ error: error.message }, error.status);
    return response(
      {
        error:
          "We could not finish this check. Your answers are still here; please try again.",
      },
      500,
    );
  }
}
