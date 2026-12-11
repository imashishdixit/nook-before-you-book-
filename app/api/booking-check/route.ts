import {
  bookingInputSchema,
  containsContactDetails,
  hasBookingSafetyConcern,
  prepareQuestionsResult,
} from "@/lib/booking-check";
import { bookingSafetyResult, runBookingCheck } from "@/lib/booking-agent";
import { ProviderError } from "@/lib/gemini";
import { readRequestJson, RequestError } from "@/lib/server-request";

export const runtime = "nodejs";
export const maxDuration = 120;
const response = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  try {
    const parsed = bookingInputSchema.safeParse(
      await readRequestJson(request, 60000),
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
        [
          input.job,
          input.priorities,
          input.city,
          ...input.offers.map((offer) => offer.text),
        ].join("\n"),
      )
    )
      return response(
        {
          error:
            "Remove email addresses, phone numbers and other personal details before sending this text.",
        },
        400,
      );
    if (!input.offers.length) return response(prepareQuestionsResult(input));
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key)
      return response(
        {
          error:
            "The AI connection is not configured. The owner needs to set GEMINI_API_KEY and restart or redeploy.",
        },
        503,
      );
    if (request.headers.get("accept")?.includes("application/x-ndjson")) {
      const encoder = new TextEncoder();
      let closed = false;
      const stream = new ReadableStream({
        async start(controller) {
          const send = (event: unknown) => {
            if (closed) return;
            try {
              controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
            } catch {
              closed = true;
            }
          };
          send({
            type: "progress",
            progress: {
              stage: "reviewing",
              message:
                "Your input is received. Checking your job and conditions.",
            },
          });
          try {
            const result = await runBookingCheck(
              input,
              key,
              process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
              (progress) => send({ type: "progress", progress }),
              request.signal,
            );
            send({ type: "result", result });
          } catch (error) {
            send({
              type: "error",
              error:
                error instanceof ProviderError
                  ? error.message
                  : "The check could not finish. Your input is unchanged.",
            });
          } finally {
            if (!closed) {
              closed = true;
              controller.close();
            }
          }
        },
        cancel() {
          closed = true;
        },
      });
      return new Response(stream, {
        headers: {
          "Content-Type": "application/x-ndjson; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    return response(
      await runBookingCheck(
        input,
        key,
        process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
        undefined,
        request.signal,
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
