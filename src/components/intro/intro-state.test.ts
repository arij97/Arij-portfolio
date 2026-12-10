import { hasWebGPU, markIntroSeen, pickIntroMode, readIntroSeen } from "./intro-state";

test("seen when key is 1", () => expect(readIntroSeen({ getItem: () => "1" })).toBe(true));

test("not seen when missing", () => expect(readIntroSeen({ getItem: () => null })).toBe(false));

test("storage that throws counts as not seen", () =>
  expect(
    readIntroSeen({
      getItem: () => {
        throw new Error("blocked");
      },
    }),
  ).toBe(false));

test("null storage counts as not seen", () => expect(readIntroSeen(null)).toBe(false));

test("markIntroSeen swallows errors", () =>
  expect(() =>
    markIntroSeen({
      setItem: () => {
        throw new Error("blocked");
      },
    }),
  ).not.toThrow());

test("markIntroSeen writes intro-seen=1", () => {
  const setItem = vi.fn();
  markIntroSeen({ setItem });
  expect(setItem).toHaveBeenCalledWith("intro-seen", "1");
});

test.each([
  [{ seen: false, reducedMotion: false, gpu: true }, "play"],
  [{ seen: true, reducedMotion: false, gpu: true }, "end"],
  // Reduced motion: the still triangle, no animated scene (review I1)
  [{ seen: false, reducedMotion: true, gpu: true }, "fallback"],
  [{ seen: true, reducedMotion: true, gpu: true }, "fallback"],
  [{ seen: false, reducedMotion: false, gpu: false }, "fallback"],
] as const)("pickIntroMode %o → %s", (opts, mode) => expect(pickIntroMode(opts)).toBe(mode));

describe("hasWebGPU", () => {
  test("false when the browser has no navigator.gpu", async () =>
    expect(await hasWebGPU({})).toBe(false));
  test("false when no adapter is available", async () =>
    expect(await hasWebGPU({ gpu: { requestAdapter: async () => null } })).toBe(false));
  test("false when requestAdapter rejects", async () =>
    expect(
      await hasWebGPU({
        gpu: {
          requestAdapter: async () => {
            throw new Error("blocked");
          },
        },
      }),
    ).toBe(false));
  test("true when an adapter is available", async () =>
    expect(await hasWebGPU({ gpu: { requestAdapter: async () => ({}) } })).toBe(true));
});
