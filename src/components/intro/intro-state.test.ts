import { markIntroSeen, pickIntroMode, readIntroSeen } from "./intro-state";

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
  [{ seen: false, reducedMotion: false, webgl: true }, "play"],
  [{ seen: true, reducedMotion: false, webgl: true }, "end"],
  [{ seen: false, reducedMotion: true, webgl: true }, "end"],
  [{ seen: false, reducedMotion: false, webgl: false }, "fallback"],
] as const)("pickIntroMode %o → %s", (opts, mode) => expect(pickIntroMode(opts)).toBe(mode));
