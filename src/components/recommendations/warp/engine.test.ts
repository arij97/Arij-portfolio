import { beforeEach, expect, test, vi } from "vitest";
import { RECOMMENDATIONS } from "../recommendations-data";
import { createEngine } from "./engine";
import { drawFace } from "./faces";
import { LINES_FROM, RISE, TIME_TO, settledAt } from "./timeline";

const view = { begin: () => true, upload: vi.fn(), card: vi.fn(), dispose: vi.fn() };
let restore = () => {};

vi.mock("./faces", () => ({ drawFace: vi.fn() }));
vi.mock("./warp", () => ({
  createWarp: (_canvas: unknown, _faces: unknown, redraw: () => void) => {
    restore = redraw;
    return view;
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ setTransform() {} } as never);
});

const engineAt = (t: number) => {
  const e = createEngine(document.createElement("canvas"), RECOMMENDATIONS)!;
  e.draw(t);
  vi.clearAllMocks();
  return e;
};

test("a card whose quote is still is not drawn or uploaded again, but stays on the track", () => {
  const e = engineAt(settledAt(0));
  e.draw(settledAt(0) + 0.1);
  expect(drawFace).not.toHaveBeenCalled();
  expect(view.upload).not.toHaveBeenCalled();
  expect(view.card).toHaveBeenCalled();
});

test("only the card whose quote is rising in is drawn again, up to its last line settling", () => {
  const e = engineAt(LINES_FROM + RISE / 2);
  e.draw(TIME_TO - 0.01);
  e.draw(TIME_TO + 0.001); // not TIME_TO itself: wrapping the loop rounds it a hair under
  e.draw(TIME_TO + 0.01);
  expect(view.upload.mock.calls).toEqual([[0], [0]]);
});

test("every face on the track is handed over again when a lost context comes back", () => {
  engineAt(settledAt(0));
  restore();
  expect(view.upload.mock.calls.length).toBe(view.card.mock.calls.length);
  expect(view.upload).toHaveBeenCalled();
});
