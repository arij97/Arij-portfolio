// @vitest-environment node
import { LIMITS } from "@/lib/assistant/limits";

const stream = vi.fn();
vi.mock("@anthropic-ai/sdk", () => {
  class APIError extends Error {
    status = 500;
  }
  class RateLimitError extends APIError {}
  return {
    default: class {
      static APIError = APIError;
      static RateLimitError = RateLimitError;
      beta = { messages: { stream } };
    },
  };
});

/** A fake SDK stream that yields text deltas, then a final message. */
function fakeStream(chunks: string[], stopReason = "end_turn") {
  return {
    async *[Symbol.asyncIterator]() {
      for (const text of chunks) {
        yield { type: "content_block_delta", delta: { type: "text_delta", text } };
      }
    },
    finalMessage: async () => ({ stop_reason: stopReason }),
    abort: () => {},
  };
}

const post = (body: unknown, ip = "1.1.1.1") =>
  new Request("http://localhost/api/assistant", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const ask = (q: string) => ({ messages: [{ role: "user", content: q }] });

let POST: (req: Request) => Promise<Response>;
beforeEach(async () => {
  vi.resetModules();
  stream.mockReset();
  process.env.ANTHROPIC_API_KEY = "test-key";
  ({ POST } = await import("./route"));
});

test("503 'not_configured' when no API key is set", async () => {
  delete process.env.ANTHROPIC_API_KEY;
  const res = await POST(post(ask("Hi")));
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ error: "not_configured" });
});

test("400 for malformed JSON or an invalid conversation", async () => {
  expect((await POST(post("{oops"))).status).toBe(400);
  expect((await POST(post({ messages: [{ role: "system", content: "x" }] }))).status).toBe(400);
  expect(stream).not.toHaveBeenCalled();
});

test(`429 after ${LIMITS.perWindow} requests from the same visitor`, async () => {
  stream.mockImplementation(() => fakeStream(["ok"]));
  for (let i = 0; i < LIMITS.perWindow; i++) expect((await POST(post(ask("Hi"), "9.9.9.9"))).status).toBe(200);
  const res = await POST(post(ask("Hi"), "9.9.9.9"));
  expect(res.status).toBe(429);
  expect(await res.json()).toEqual({ error: "rate_limited" });
});

test("streams the answer as plain text", async () => {
  stream.mockImplementation(() => fakeStream(["Arij is ", "a Design Engineer."]));
  const res = await POST(post(ask("What does Arij do?")));
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toMatch(/text\/plain/);
  expect(await res.text()).toBe("Arij is a Design Engineer.");
});

test("sends the cached system prompt, the default safety fallback, and low effort", async () => {
  stream.mockImplementation(() => fakeStream(["ok"]));
  await (await POST(post(ask("Hi")))).text();
  const params = stream.mock.calls[0][0];
  expect(params.model).toBe("claude-opus-5-5");
  expect(params.betas).toContain("server-side-fallback-2026-07-01");
  expect(params.fallbacks).toBe("default");
  expect(params.output_config).toEqual({ effort: "low" });
  expect(params.system[0].cache_control).toEqual({ type: "ephemeral" });
  expect(params.messages).toEqual([{ role: "user", content: "Hi" }]);
});

test("a refusal ends with a polite pointer to contact Arij", async () => {
  stream.mockImplementation(() => fakeStream([], "refusal"));
  expect(await (await POST(post(ask("Hi")))).text()).toMatch(/contact Arij/i);
});

test("an API failure mid-stream ends with a friendly message, not a broken response", async () => {
  stream.mockImplementation(() => ({
    async *[Symbol.asyncIterator]() {
      throw new Error("boom");
    },
    finalMessage: async () => ({}),
    abort: () => {},
  }));
  const res = await POST(post(ask("Hi")));
  expect(res.status).toBe(200);
  expect(await res.text()).toMatch(/try again/i);
});
