import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PINK, PINK_RGB, VIOLET } from "./brand";

const CSS = "src/app/globals.css";
const css = readFileSync(CSS, "utf8");

test("the canvas colours are the same as the CSS ones", () => {
  expect(css).toContain(`--accent-brand: ${PINK};`);
  expect(css).toContain(`--accent-deep: ${VIOLET};`);
});

test("PINK_RGB is the pink, as three numbers", () => {
  const hex = PINK_RGB.split(", ").map((n) => Number(n).toString(16).padStart(2, "0"));
  expect(`#${hex.join("")}`).toBe(PINK);
});

test("no brand colour typed by hand: use bg-brand, text-brand, bg-brand-deep, or brand.ts in canvas", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" })
    .map((f) => join("src", f))
    .filter((f) => /\.(tsx?|css)$/.test(f) && !/brand(\.test)?\.ts$/.test(f));
  expect(files.length).toBeGreaterThan(50);
  const values = [PINK, VIOLET].flatMap((c) => [c.slice(1), PINK_RGB, PINK_RGB.replaceAll(",", "")]);
  const typed = files.filter((f) => {
    const text = readFileSync(f, "utf8").replace(/^\s*--accent-(brand|deep): #\w+;/gm, "");
    return values.some((v) => text.toLowerCase().includes(v));
  });
  expect(typed).toEqual([]);
});
