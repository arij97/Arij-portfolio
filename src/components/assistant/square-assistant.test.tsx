import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { askAssistant } from "./ask";
import { STARTERS, SquareAssistant, TEASER_KEY } from "./square-assistant";

/** A fetch Response whose body streams the given chunks. */
function streamed(chunks: string[]) {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      for (const ch of chunks) c.enqueue(enc.encode(ch));
      c.close();
    },
  });
  return new Response(body, { status: 200, headers: { "content-type": "text/plain" } });
}
const jsonError = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), { status, headers: { "content-type": "application/json" } });

const setScroll = (y: number) => {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
};

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  sessionStorage.clear();
  setScroll(0);
});
afterEach(() => vi.unstubAllGlobals());

async function openPanel() {
  const user = userEvent.setup();
  render(<SquareAssistant />);
  setScroll(5000);
  await user.click(screen.getByRole("button", { name: "Ask about Arij" }));
  return { user, dialog: await screen.findByRole("dialog", { name: "Ask about Arij" }) };
}

test("hidden during the intro (out of the Tab order), shown once you scroll", () => {
  render(<SquareAssistant />);
  // While hidden it's aria-hidden, which also blanks its accessible name, so find it by label.
  const button = screen.getByTestId("assistant-button");
  expect(button).toHaveAttribute("tabindex", "-1");
  expect(button).toHaveAttribute("aria-hidden", "true");
  setScroll(5000);
  expect(button).not.toHaveAttribute("tabindex", "-1");
  expect(button).not.toHaveAttribute("aria-hidden");
  expect(screen.getByRole("button", { name: "Ask about Arij" })).toBe(button);
});

test("opens a labelled panel with an AI notice and starter questions", async () => {
  const { dialog } = await openPanel();
  expect(within(dialog).getByText(/answers come from Arij's CV/i)).toBeInTheDocument();
  for (const q of STARTERS) expect(within(dialog).getByRole("button", { name: q })).toBeInTheDocument();
});

test("a starter question streams an answer and announces it to screen readers", async () => {
  fetchMock.mockResolvedValue(streamed(["Arij is ", "a Design Engineer."]));
  const { user, dialog } = await openPanel();
  await user.click(within(dialog).getByRole("button", { name: STARTERS[0] }));

  expect(fetchMock).toHaveBeenCalledWith(
    "/api/assistant",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ messages: [{ role: "user", content: STARTERS[0] }] }),
    }),
  );
  await waitFor(() => expect(within(dialog).getByTestId("answer-0")).toHaveTextContent("Arij is a Design Engineer."));
  expect(screen.getByTestId("assistant-announcer")).toHaveTextContent("Arij is a Design Engineer.");
});

test("typing a question and pressing Enter sends it", async () => {
  fetchMock.mockResolvedValue(streamed(["Yes."]));
  const { user, dialog } = await openPanel();
  await user.type(within(dialog).getByRole("textbox", { name: "Your question" }), "Does Arij code?{Enter}");
  await waitFor(() => expect(within(dialog).getByTestId("answer-0")).toHaveTextContent("Yes."));
});

test("not set up yet (503): a clear message with Arij's email", async () => {
  fetchMock.mockResolvedValue(jsonError(503, "not_configured"));
  const { user, dialog } = await openPanel();
  await user.click(within(dialog).getByRole("button", { name: STARTERS[0] }));
  const alert = await within(dialog).findByRole("alert");
  expect(alert).toHaveTextContent(/isn.t set up yet/i);
  expect(within(alert).getByRole("link", { name: /Arij\.benhammadiii@gmail\.com/i })).toHaveAttribute(
    "href",
    "mailto:Arij.benhammadiii@gmail.com",
  );
});

test("rate limited (429): asks to try again later", async () => {
  fetchMock.mockResolvedValue(jsonError(429, "rate_limited"));
  const { user, dialog } = await openPanel();
  await user.click(within(dialog).getByRole("button", { name: STARTERS[1] }));
  expect(await within(dialog).findByRole("alert")).toHaveTextContent(/try again in a few minutes/i);
});

test("offline: says it couldn't reach the assistant", async () => {
  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  const { user, dialog } = await openPanel();
  await user.click(within(dialog).getByRole("button", { name: STARTERS[2] }));
  expect(await within(dialog).findByRole("alert")).toHaveTextContent(/couldn.t reach/i);
});

test("a failed question isn't sent again in later history", async () => {
  fetchMock.mockResolvedValueOnce(jsonError(429, "rate_limited")).mockResolvedValueOnce(streamed(["ok"]));
  const { user, dialog } = await openPanel();
  await user.click(within(dialog).getByRole("button", { name: STARTERS[0] }));
  await within(dialog).findByRole("alert");
  await user.type(within(dialog).getByRole("textbox", { name: "Your question" }), "Second{Enter}");
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ messages: [{ role: "user", content: "Second" }] });
});

test("Esc closes the panel", async () => {
  const { user } = await openPanel();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

describe("making the assistant obvious", () => {
  test("the button carries a visible label, so its purpose is clear (and its name matches)", () => {
    render(<SquareAssistant />);
    setScroll(5000);
    const button = screen.getByRole("button", { name: "Ask about Arij" });
    expect(button).toHaveTextContent("Ask about Arij");
  });

  test("a one-time invitation sharpens in once you scroll past the intro", () => {
    render(<SquareAssistant />);
    expect(screen.queryByTestId("assistant-teaser")).toBeNull();
    setScroll(5000);
    expect(screen.getByTestId("assistant-teaser")).toHaveTextContent(/bring Arij.s work into focus/i);
  });

  test("dismissing it hides it for the rest of the visit", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<SquareAssistant />);
    setScroll(5000);
    await user.click(screen.getByRole("button", { name: "Dismiss", hidden: true }));
    expect(screen.queryByTestId("assistant-teaser")).toBeNull();
    expect(sessionStorage.getItem(TEASER_KEY)).toBe("1");
    unmount();
    render(<SquareAssistant />);
    setScroll(5000);
    expect(screen.queryByTestId("assistant-teaser")).toBeNull();
  });

  test("the invitation is visual only (screen readers already have the labelled button)", () => {
    render(<SquareAssistant />);
    setScroll(5000);
    expect(screen.getByTestId("assistant-teaser")).toHaveAttribute("aria-hidden", "true");
  });

  test("clicking the invitation opens the assistant", async () => {
    const user = userEvent.setup();
    render(<SquareAssistant />);
    setScroll(5000);
    await user.click(screen.getByTestId("assistant-teaser-open"));
    expect(await screen.findByRole("dialog", { name: "Ask about Arij" })).toBeInTheDocument();
  });

  test("asking from elsewhere (a project card) opens the panel with that question sent", async () => {
    fetchMock.mockResolvedValue(streamed(["It's a design system."]));
    render(<SquareAssistant />);
    act(() => askAssistant("Tell me about the design system project."));
    const dialog = await screen.findByRole("dialog", { name: "Ask about Arij" });
    await waitFor(() => expect(within(dialog).getByTestId("answer-0")).toHaveTextContent("It's a design system."));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).messages[0].content).toBe(
      "Tell me about the design system project.",
    );
  });
});
