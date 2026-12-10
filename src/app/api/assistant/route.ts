import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "@/lib/assistant/knowledge";
import { createRateLimiter, validateChat } from "@/lib/assistant/limits";

// The square assistant: answers recruiters' questions about Arij, streamed as plain text.
// The API key stays on the server (ANTHROPIC_API_KEY in .env.local or the host's env).

// Runs on the Node.js runtime (Next's default; a `runtime` export isn't allowed with cacheComponents).

const REFUSAL_TEXT = "I can't help with that one. For anything else, please contact Arij directly by email or LinkedIn.";
const FAILURE_TEXT = "\n\nSorry, something went wrong on my side. Please try again in a moment, or contact Arij directly.";

const limit = createRateLimiter();

export async function POST(req: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "not_configured" }, { status: 503 });
  }

  const visitor = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!limit(visitor)) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid", detail: "Malformed JSON." }, { status: 400 });
  }
  const chat = validateChat(body);
  if (!chat.ok) {
    return Response.json({ error: "invalid", detail: chat.error }, { status: 400 });
  }

  const client = new Anthropic();
  const stream = client.beta.messages.stream({
    model: "claude-opus-5-5",
    max_tokens: 2048,
    // Short factual answers: low effort keeps them fast and cheap.
    output_config: { effort: "low" },
    // If a safety classifier declines, the API re-runs on Anthropic's recommended fallback.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    // Stable prefix, cached between visitors.
    system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
    messages: chat.messages,
  });

  const encoder = new TextEncoder();
  const body$ = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") controller.enqueue(encoder.encode(REFUSAL_TEXT));
      } catch (error) {
        if (error instanceof Anthropic.RateLimitError) {
          console.error("[assistant] Anthropic rate limit", error.status);
        } else if (error instanceof Anthropic.APIError) {
          console.error("[assistant] Anthropic API error", error.status, error.message);
        } else {
          console.error("[assistant] stream failed", error);
        }
        controller.enqueue(encoder.encode(FAILURE_TEXT));
      } finally {
        controller.close();
      }
    },
    cancel() {
      // Visitor closed the panel or navigated away: stop generating (and billing).
      stream.abort();
    },
  });

  return new Response(body$, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
