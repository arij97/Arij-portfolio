// Guardrails for the square assistant's API route: request shape and abuse limits.

export const LIMITS = {
  maxChars: 500, // per message
  maxMessages: 12, // per conversation (6 back-and-forths)
  perWindow: 10, // requests per visitor per window
  windowMs: 10 * 60 * 1000, // 10 minutes
} as const;

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type ChatValidation =
  | { ok: true; messages: ChatMessage[] }
  | { ok: false; error: string };

/**
 * Accepts only alternating user/assistant text turns that start and end with the
 * visitor, within the length limits. No system turns can be injected from the browser.
 */
export function validateChat(body: unknown): ChatValidation {
  const raw = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(raw) || raw.length === 0) return { ok: false, error: "No messages." };
  if (raw.length > LIMITS.maxMessages) return { ok: false, error: "Conversation too long." };

  const messages: ChatMessage[] = [];
  for (const [i, m] of raw.entries()) {
    const role = (m as { role?: unknown })?.role;
    const content = (m as { content?: unknown })?.content;
    const expected = i % 2 === 0 ? "user" : "assistant";
    if (role !== expected) return { ok: false, error: "Messages out of order." };
    if (typeof content !== "string") return { ok: false, error: "Invalid message." };
    const text = content.trim();
    if (!text) return { ok: false, error: "Empty message." };
    if (text.length > LIMITS.maxChars) return { ok: false, error: "Message too long." };
    messages.push({ role: expected, content: text });
  }
  if (messages.at(-1)?.role !== "user") return { ok: false, error: "Last message must be the visitor's." };
  return { ok: true, messages };
}

/**
 * Fixed-window rate limiter per visitor key (IP). In-memory, so it's per server
 * instance: a first line of defence, not a global quota.
 */
export function createRateLimiter(now: () => number = Date.now) {
  const hits = new Map<string, { start: number; count: number }>();
  return (key: string): boolean => {
    const t = now();
    const entry = hits.get(key);
    if (!entry || t - entry.start > LIMITS.windowMs) {
      hits.set(key, { start: t, count: 1 });
      if (hits.size > 5000) hits.clear(); // keep memory bounded
      return true;
    }
    if (entry.count >= LIMITS.perWindow) return false;
    entry.count++;
    return true;
  };
}
