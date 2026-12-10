# Animated Intro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the home page's animated intro: a 3D triangle whose edges light up in #ff3b12, the name fading in, then a scroll handoff where the triangle becomes the top-left logo above a placeholder hero.

**Architecture:** Timing and storage logic live in small pure TypeScript modules with unit tests. A client-only React Three Fiber scene reads the timeline each frame. An `Intro` section component owns the HTML layer (name, skip, scroll hint, fallback) and decides whether to play, show the end state or show the static fallback.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind 4, shadcn/ui (base-nova), three + @react-three/fiber + @react-three/drei, Vitest + Testing Library (added in Task 1).

**Spec:** `docs/superpowers/specs/2026-12-10-animated-intro-design.md`

## Global Constraints

- Accent color is exactly `#ff3b12`, used only for glow, lines, small markers and hover. No large color blocks.
- Background near-black, type off-white, grays: use existing shadcn tokens (`bg-background`, `text-foreground`, `text-muted-foreground`).
- Copy, exactly: "Arij Ben Hammadi", "Senior UX Designer", "Scroll", "Skip intro", hero "Unpack the practice." (draft copy).
- Timeline (seconds): outline 0–0.6, edge light 0.6–2.0, floor glow + name 2.0–2.6, scroll hint from 2.6.
- `sessionStorage` key: `intro-seen`, value `"1"`.
- No `window`/`document` access during server render (Next.js SSR).
- Check layouts at 375px, about 480px and desktop before calling a task done.

## Review Focus

1. `sessionStorage` throws (Safari private mode, blocked storage): the intro must play, not crash. Test in Task 2.
2. Visitor scrolls before the animation finishes: handoff still works and the timeline doesn't jump or restart. Checked in Task 5's browser pass.
3. Keyboard users: "Skip intro" is reachable with Tab, Esc skips, and clicking a link or button inside the intro doesn't double-trigger skip. Test in Task 4.
4. Server render: the first HTML has the name visible and no hydration warnings in the console. Checked in Task 4's browser pass.
5. Phone rotated or window resized mid-intro: canvas resizes, no stretching. Checked in Task 5's browser pass.

---

### Task 1: Test setup, accent token and timeline

**Files:**
- Modify: `package.json` (add `"test": "vitest run"` script)
- Create: `vitest.config.ts`
- Modify: `src/app/globals.css` (accent token)
- Create: `src/components/intro/timeline.ts`
- Test: `src/components/intro/timeline.test.ts`

**Interfaces:**
- Produces: `INTRO_DURATION = 2.6`; `introFrame(t: number): IntroFrame` where `IntroFrame = { outline: number; edges: number; floor: number; name: number; hint: number }`. `outline`, `floor`, `name`, `hint` are 0..1 opacities. `edges` is 0..3 (how many of the three edges are lit, fractional while the light travels).
- Produces: Tailwind color `brand` (`text-brand`, `bg-brand`) from `--accent-brand: #ff3b12`.

- [ ] **Step 1: Install test tools**

Run: `npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/user-event`
`vitest.config.ts`: react plugin, `environment: "jsdom"`, alias `@` → `./src`.

- [ ] **Step 2: Write the failing test**

```ts
import { introFrame, INTRO_DURATION } from "./timeline";
test("starts dark", () => expect(introFrame(0)).toEqual({ outline: 0, edges: 0, floor: 0, name: 0, hint: 0 }));
test("outline fully in at 0.6s, no edges yet", () => { const f = introFrame(0.6); expect(f.outline).toBe(1); expect(f.edges).toBe(0); });
test("edges light in order", () => { expect(introFrame(1.3).edges).toBeCloseTo(1.5, 1); expect(introFrame(2.0).edges).toBe(3); });
test("floor and name fade 2.0 to 2.6", () => { expect(introFrame(2.3).name).toBeCloseTo(0.5, 1); expect(introFrame(2.6).floor).toBe(1); });
test("hint appears from 2.6", () => { expect(introFrame(2.5).hint).toBe(0); expect(introFrame(3.0).hint).toBeGreaterThan(0); });
test("end state is stable", () => expect(introFrame(99)).toEqual({ outline: 1, edges: 3, floor: 1, name: 1, hint: 1 }));
test("negative time clamps", () => expect(introFrame(-1)).toEqual(introFrame(0)));
test("duration", () => expect(INTRO_DURATION).toBe(2.6));
```

- [ ] **Step 3: Run to verify it fails**

Run: `npx vitest run src/components/intro/timeline.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 4: Implement `introFrame` in `timeline.ts`**

Linear ramps with clamping. Use a smooth ease (smoothstep) for opacities only. Keep `edges` linear so 1.3s gives 1.5. Hint fades over 0.4s from 2.6s.

- [ ] **Step 5: Add the accent token**

In `globals.css`: `--accent-brand: #ff3b12;` in `:root` (same in `.dark`), and `--color-brand: var(--accent-brand);` inside `@theme inline`.

- [ ] **Step 6: Run tests, verify pass**

Run: `npm test`. Expected: all 8 pass.

- [ ] **Step 7: Commit**

`git commit -m "Add intro timeline, accent token and test setup"`

---

### Task 2: Intro state (once per visit, reduced motion, WebGL check)

**Files:**
- Create: `src/components/intro/intro-state.ts`
- Test: `src/components/intro/intro-state.test.ts`

**Interfaces:**
- Produces: `type IntroMode = "play" | "end" | "fallback"`
- Produces: `readIntroSeen(storage: Pick<Storage, "getItem"> | null): boolean` (false on throw or null)
- Produces: `markIntroSeen(storage: Pick<Storage, "setItem"> | null): void` (never throws)
- Produces: `pickIntroMode(opts: { seen: boolean; reducedMotion: boolean; webgl: boolean }): IntroMode`, where no WebGL → `"fallback"`, else seen or reducedMotion → `"end"`, else `"play"`.
- Produces: `hasWebGL(): boolean` (creates a canvas, tries `webgl2` then `webgl`, false on throw)
- Produces: `useIntroMode(): { mode: IntroMode | null; skip: () => void }`. `null` until mounted (server and first client render). `skip()` sets mode to `"end"` and marks seen. The hook marks seen when mode is `"play"` too.

- [ ] **Step 1: Write the failing tests**

```ts
test("seen when key is 1", () => expect(readIntroSeen({ getItem: () => "1" })).toBe(true));
test("not seen when missing", () => expect(readIntroSeen({ getItem: () => null })).toBe(false));
test("storage that throws counts as not seen", () => expect(readIntroSeen({ getItem: () => { throw new Error(); } })).toBe(false));
test("null storage counts as not seen", () => expect(readIntroSeen(null)).toBe(false));
test("markIntroSeen swallows errors", () => expect(() => markIntroSeen({ setItem: () => { throw new Error(); } })).not.toThrow());
test("markIntroSeen writes intro-seen=1", () => { const setItem = vi.fn(); markIntroSeen({ setItem }); expect(setItem).toHaveBeenCalledWith("intro-seen", "1"); });
test.each([
  [{ seen: false, reducedMotion: false, webgl: true }, "play"],
  [{ seen: true, reducedMotion: false, webgl: true }, "end"],
  [{ seen: false, reducedMotion: true, webgl: true }, "end"],
  [{ seen: false, reducedMotion: false, webgl: false }, "fallback"],
])("pickIntroMode %o → %s", (opts, mode) => expect(pickIntroMode(opts)).toBe(mode));
```

- [ ] **Step 2: Run, verify it fails.** `npx vitest run src/components/intro/intro-state.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement the functions and `useIntroMode` in `intro-state.ts`** (`"use client"` on the hook's module is fine; the pure functions stay importable in tests). Reduced motion comes from `matchMedia("(prefers-reduced-motion: reduce)")`, read inside `useEffect`.
- [ ] **Step 4: Run, verify pass.** `npm test`. Expected: all pass.
- [ ] **Step 5: Commit.** `git commit -m "Add intro mode logic: once per visit, reduced motion, WebGL check"`

---

### Task 3: 3D scene

**Files:**
- Create: `src/components/intro/intro-scene.tsx`

**Interfaces:**
- Consumes: `introFrame`, `INTRO_DURATION` (Task 1).
- Produces: `default export function IntroScene(props: { animate: boolean; handoff: number }): JSX.Element`. `animate=false` renders the end frame with no motion and no pointer light. `handoff` is 0..1 scroll progress (Task 5 drives it). Client-only. Loaded with `next/dynamic` and `ssr: false`.

- [ ] **Step 1: Build the scene in `intro-scene.tsx`**
  - `<Canvas dpr={[1, 2]}>` (cap at `1.25` when `matchMedia("(pointer: coarse)")`), `aria-hidden`, transparent, camera looking straight at an equilateral triangle centered slightly above middle.
  - Triangle: dark-gray outline (three line segments) at opacity `frame.outline`.
  - Lit edges: overlay segments in `#ff3b12`, each drawn to its partial length from `frame.edges` (edge i lit fraction = clamp(edges − i, 0, 1)), with additive-blended glow (a wider, low-opacity copy of each segment).
  - Floor: a horizontal plane below the triangle with a radial gradient texture in `#ff3b12`, opacity `0.35 * frame.floor`.
  - Idle light: after `INTRO_DURATION`, a point of light offset follows the pointer (lerped). On coarse pointers it orbits slowly (one turn every 8s) instead.
  - Handoff: the triangle group scales from 1 to 0.15 and moves toward the top-left of the view as `handoff` goes 0 → 1. Canvas opacity fades to 0 between 0.85 and 1.
  - Time: `useFrame` clock elapsed when `animate`, else fixed at 99.
- [ ] **Step 2: Temporarily render it on `page.tsx`** with `animate` true and `handoff` 0, and check it in the browser at desktop and 375px. Expected: outline fades in, edges light one after another in orange-red, floor glows, no console errors.
- [ ] **Step 3: Commit.** `git commit -m "Add intro 3D scene"`

---

### Task 4: Intro section (HTML layer, skip, fallback)

**Files:**
- Create: `src/components/intro/intro.tsx`
- Create: `src/components/intro/intro-fallback.tsx` (inline SVG of the lit triangle, with an accent glow via an SVG blur filter)
- Test: `src/components/intro/intro.test.tsx`

**Interfaces:**
- Consumes: `useIntroMode` (Task 2), `IntroScene` (Task 3), `introFrame` (Task 1).
- Produces: `export function Intro(): JSX.Element`, a `<section>` that is `min-h-svh`, the top of the home page.

- [ ] **Step 1: Write the failing tests** (mock `IntroScene` to a stub; mock `useIntroMode`)

```tsx
test("name and title are real text on first render", () => { render(<Intro />); expect(screen.getByRole("heading", { name: "Arij Ben Hammadi" })).toBeInTheDocument(); expect(screen.getByText("Senior UX Designer")).toBeInTheDocument(); });
test("skip button is focusable and calls skip", async () => { /* mode play */ await user.tab(); expect(screen.getByRole("button", { name: "Skip intro" })).toHaveFocus(); await user.keyboard("{Enter}"); expect(skip).toHaveBeenCalledTimes(1); });
test("Esc skips", async () => { /* mode play */ await user.keyboard("{Escape}"); expect(skip).toHaveBeenCalled(); });
test("click on the skip button calls skip once, not twice", async () => { /* mode play */ await user.click(screen.getByRole("button", { name: "Skip intro" })); expect(skip).toHaveBeenCalledTimes(1); });
test("no skip button in end mode", () => { /* mode end */ expect(screen.queryByRole("button", { name: "Skip intro" })).toBeNull(); });
test("fallback mode shows the static triangle, not the scene", () => { /* mode fallback */ expect(screen.getByTestId("intro-fallback")).toBeInTheDocument(); expect(screen.queryByTestId("intro-scene")).toBeNull(); });
```

- [ ] **Step 2: Run, verify it fails.**
- [ ] **Step 3: Implement `Intro`.**
  - Name block is always in the HTML. Its opacity follows `introFrame(t).name` in `"play"` mode, and it's fully visible in `"end"`/`"fallback"` mode and when `mode` is `null` (server render), so the page is never blank. Drive opacity with a small `requestAnimationFrame` loop, not React state per frame.
  - `"Skip intro"`: shadcn `Button` `variant="ghost"` `size="sm"`, bottom-right, only in `"play"` mode until the intro ends.
  - Esc keydown and a click on the section background call `skip()`. The skip button stops propagation.
  - "Scroll" hint: bottom-center, small gray uppercase, opacity from `hint`.
  - Section uses `bg-background text-foreground`.
- [ ] **Step 4: Run tests, verify pass.**
- [ ] **Step 5: Browser check.** Load `/`. Name visible immediately, no hydration warnings. Skip with Esc, the button and a click. Reload: plays again (new tab session is not guaranteed; open a new tab to confirm it replays, same tab shows end state). Turn on Reduce Motion in macOS settings, or emulate it: end state, no motion.
- [ ] **Step 6: Commit.** `git commit -m "Add intro section with skip, once-per-visit and fallback"`

---

### Task 5: Scroll handoff, logo and hero placeholder

**Files:**
- Create: `src/components/site-logo.tsx` (small SVG triangle, fixed top-left, `aria-label="Arij Ben Hammadi, home"` link to `/`)
- Create: `src/components/hero-placeholder.tsx`
- Modify: `src/components/intro/intro.tsx` (scroll progress → `handoff`)
- Modify: `src/app/page.tsx` (render `Intro` then `HeroPlaceholder`; drop the setup-check page)

**Interfaces:**
- Consumes: `Intro` (Task 4), `IntroScene` `handoff` prop (Task 3).
- Produces: `SiteLogo({ visible: boolean })`, `HeroPlaceholder()`.

- [ ] **Step 1: Scroll progress.** In `Intro`, `handoff = clamp(scrollY / (0.8 * innerHeight), 0, 1)` via a passive scroll listener writing to a ref. `SiteLogo` becomes visible (opacity transition 300ms) when `handoff >= 0.9`. Scrolling before the timeline finishes must not restart it.
- [ ] **Step 2: Hero placeholder.** A section with the headline "Unpack the practice." in large tight off-white type and a `{/* [DRAFT COPY] */}` comment. Slides up 24px and fades in when it enters the viewport (IntersectionObserver plus a CSS transition; no transition when reduced motion is on).
- [ ] **Step 3: Browser checks at 375px, about 480px and desktop.** Watch the full intro. Scroll partway through the animation (Review Focus 2). Resize and rotate (Review Focus 5). Check the logo appears and links home, and that there's no horizontal scroll.
- [ ] **Step 4: Full checks.** `npm test`, `npm run lint` and `npm run build` all pass. No console errors.
- [ ] **Step 5: Commit.** `git commit -m "Add scroll handoff, site logo and hero placeholder"`
