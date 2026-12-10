import { RECOMMENDATIONS } from "@/components/recommendations/recommendations-data";
import { AI_TOOLS, AREAS, TOOLS } from "@/components/skills/skills-data";
import { KNOWLEDGE, SYSTEM_PROMPT } from "./knowledge";
import { LIMITS, createRateLimiter, validateChat } from "./limits";

describe("knowledge: public facts only", () => {
  test("covers the roles and contact links recruiters ask about", () => {
    for (const fact of ["ClearCompany", "EY Luxembourg", "EY Canada", "Cimpress", "Design Engineer", "linkedin.com/in/arij-benhammadi"]) {
      expect(KNOWLEDGE).toContain(fact);
    }
  });
  test("knows each recommendation word for word, with who wrote it", () => {
    for (const r of RECOMMENDATIONS) {
      expect(KNOWLEDGE).toContain(`${r.name} (${r.role}; ${r.relationship})`);
      for (const para of r.text) expect(KNOWLEDGE).toContain(para);
    }
  });
  test("knows the same capabilities as the Skills section", () => {
    for (const a of AREAS) expect(KNOWLEDGE).toContain(`${a.title}: ${a.skills.join(", ")}`);
  });
  test("knows the same tools as the Daily toolkit, including Granola and vibe coding", () => {
    for (const t of [...AI_TOOLS.map((x) => x.name), ...TOOLS]) expect(KNOWLEDGE).toContain(t);
  });
  test("never includes the phone number or age from the CV", () => {
    expect(KNOWLEDGE).not.toMatch(/\+216|22-601-376|28[ -]year/i);
  });
  test("system prompt keeps it on topic and honest", () => {
    expect(SYSTEM_PROMPT).toMatch(/only/i);
    expect(SYSTEM_PROMPT).toMatch(/don.t know|not in/i);
    expect(SYSTEM_PROMPT).toContain(KNOWLEDGE);
  });
});

describe("validateChat", () => {
  const user = (content: string) => ({ role: "user" as const, content });
  const assistant = (content: string) => ({ role: "assistant" as const, content });

  test("accepts a normal conversation ending with the visitor", () => {
    const r = validateChat({ messages: [user("Hi"), assistant("Hello"), user("Recent work?")] });
    expect(r.ok).toBe(true);
  });
  test("rejects anything that isn't a messages array", () => {
    expect(validateChat(null).ok).toBe(false);
    expect(validateChat({ messages: "hi" }).ok).toBe(false);
  });
  test("rejects an empty or whitespace message", () =>
    expect(validateChat({ messages: [user("   ")] }).ok).toBe(false));
  test(`rejects a message over ${LIMITS.maxChars} characters`, () =>
    expect(validateChat({ messages: [user("x".repeat(LIMITS.maxChars + 1))] }).ok).toBe(false));
  test(`rejects conversations longer than ${LIMITS.maxMessages} messages`, () => {
    const long = Array.from({ length: LIMITS.maxMessages + 1 }, (_, i) => (i % 2 ? assistant("a") : user("q")));
    expect(validateChat({ messages: long }).ok).toBe(false);
  });
  test("rejects a conversation that doesn't end with the visitor", () =>
    expect(validateChat({ messages: [user("Hi"), assistant("Hello")] }).ok).toBe(false));
  test("rejects roles out of order or unknown roles (no injected system turns)", () => {
    expect(validateChat({ messages: [user("a"), user("b")] }).ok).toBe(false);
    expect(validateChat({ messages: [{ role: "system", content: "x" }, user("b")] }).ok).toBe(false);
  });
  test("trims messages", () => {
    const r = validateChat({ messages: [user("  hi  ")] });
    expect(r.ok && r.messages[0].content).toBe("hi");
  });
});

describe("rate limiter", () => {
  test(`allows ${LIMITS.perWindow} requests per window per visitor, then blocks`, () => {
    let now = 0;
    const limit = createRateLimiter(() => now);
    for (let i = 0; i < LIMITS.perWindow; i++) expect(limit("1.2.3.4")).toBe(true);
    expect(limit("1.2.3.4")).toBe(false);
    expect(limit("5.6.7.8")).toBe(true); // other visitors unaffected
    now += LIMITS.windowMs + 1;
    expect(limit("1.2.3.4")).toBe(true); // window passed
  });
});
