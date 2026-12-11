import {
  bookingInputSchema,
  containsContactDetails,
  hasBookingSafetyConcern,
} from "@/lib/booking-check";
import { bookingSafetyResult, runBookingCheck } from "@/lib/booking-agent";
import { ProviderError } from "@/lib/gemini";
import { readRequestJson, RequestError } from "@/lib/server-request";

export const runtime = "nodejs";
export const maxDuration = 90;
const response = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  try {
    const parsed = bookingInputSchema.safeParse(
      await readRequestJson(request, 40000),
    );
    if (!parsed.success)
      return response(
        { error: parsed.error.issues.map((issue) => issue.message).join(" ") },
        400,
      );
    const input = parsed.data;
    if (hasBookingSafetyConcern(input))
      return response(bookingSafetyResult(input));
    if (
      containsContactDetails(
        `${input.job}\n${input.priorities}\n${input.offerText}`,
      )
    )
      return response(
        {
          error:
            "Remove email addresses, phone numbers and other personal details before sending this text.",
        },
        400,
      );
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key)
      return response(
        {
          error:
            "The AI connection is not configured. The owner needs to set GEMINI_API_KEY and restart or redeploy.",
        },
        503,
      );
    return response(
      await runBookingCheck(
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
          "We could not finish the check. Your input is unchanged; please try again.",
      },
      500,
    );
  }
}
