"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import type { Ripple } from "./glass-ripple";
import type { Project } from "./projects";

const isMouse = (e: PointerEvent) =>
  e.pointerType === "mouse" || e.pointerType === "pen";

/**
 * No screenshot yet: a black frame with a picture icon that slowly breathes from blur into focus,
 * over a faint drifting red glow. Sharp on hover. Decorative; still with reduced motion.
 */
function Placeholder({ featured }: { featured: boolean }) {
  return (
    <div
      data-testid="shot-placeholder"
      className="absolute inset-0 grid place-items-center"
    >
      <span aria-hidden="true" className="shot-glow absolute inset-0" />
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn(
          "shot-icon relative text-white/70 transition-[filter,opacity] group-hover:text-white",
          featured ? "size-16 sm:size-20" : "size-12 sm:size-14",
        )}
      >
        <rect x="5" y="9" width="38" height="30" rx="2" />
        <circle cx="17" cy="19" r="3.5" />
        <path d="M5 33 L17 25 L25 31 L33 23 L43 31" />
      </svg>
    </div>
  );
}

/**
 * A project's screenshot slot.
 * - No screenshot yet: an animated placeholder (decorative).
 * - Screenshot: blur to focus. It settles from grey and slightly zoomed into colour as the card
 *   scrolls in; on hover a red square lens shows the work sharp while the rest softens (mouse
 *   only). Featured cards get a WebGPU glass ripple instead when the browser supports it.
 * - Reduced motion or touch: just the sharp screenshot.
 */
export function WorkShot({
  project,
  featured = false,
  top = false,
  className,
}: {
  project: Project;
  featured?: boolean;
  /** The page's #1 project: carries the one accent square (passed in, since props cross from server to client) */
  top?: boolean;
  className?: string;
}) {
  const shot = project.shot;
  const frame = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const square = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ripple = useRef<Ripple | null>(null);
  const target = useRef({ x: 0, y: 0 });
  const [motion, setMotion] = useState<{ hover: boolean; gpu: boolean }>({
    hover: false,
    gpu: false,
  });
  const [rippleReady, setRippleReady] = useState(false);
  const [hovering, setHovering] = useState(false);

  // What this device can do: hover with a mouse, motion allowed, WebGPU for the ripple
  useEffect(() => {
    if (!shot || !window.matchMedia) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const hover = window.matchMedia("(hover: hover)").matches && !reduced;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setMotion({ hover, gpu: hover && featured && "gpu" in navigator });
  }, [shot, featured]);

  // Featured: start the ripple once the card is near the screen; fall back to the lens on failure
  useEffect(() => {
    if (!shot || !motion.gpu || !canvas.current) return;
    const el = canvas.current;
    let cancelled = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        import("./glass-ripple")
          .then(({ createRipple }) => createRipple(el, shot.src))
          .then((r) => {
            if (cancelled) return r.dispose();
            ripple.current = r;
            setRippleReady(true);
          })
          .catch(() => setMotion((m) => ({ ...m, gpu: false })));
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      ripple.current?.dispose();
      ripple.current = null;
    };
  }, [shot, motion.gpu]);

  const useRipple = motion.gpu && rippleReady;
  const lensOn = !!shot && motion.hover && !useRipple;

  // Lens: glide the square toward the pointer while hovering
  useEffect(() => {
    if (!lensOn || !hovering) return;
    let raf = 0;
    const pos = { ...target.current };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = frame.current;
      if (!el || !lens.current || !square.current) return;
      pos.x += (target.current.x - pos.x) * 0.18;
      pos.y += (target.current.y - pos.y) * 0.18;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const half = square.current.offsetWidth / 2;
      square.current.style.transform = `translate3d(${pos.x - half}px, ${pos.y - half}px, 0)`;
      lens.current.style.clipPath = `inset(${pos.y - half}px ${w - pos.x - half}px ${h - pos.y - half}px ${pos.x - half}px)`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [lensOn, hovering]);

  const local = (e: PointerEvent) => {
    const r = frame.current?.getBoundingClientRect();
    return {
      x: e.clientX - (r?.left ?? 0),
      y: e.clientY - (r?.top ?? 0),
      w: r?.width ?? 1,
      h: r?.height ?? 1,
    };
  };

  if (!shot) {
    return (
      <div
        data-testid="work-preview"
        aria-hidden="true"
        className={cn(
          "tone-fixed group/ph relative overflow-hidden border border-black/10 bg-black",
          className,
        )}
      >
        <Placeholder featured={featured} />
        {top && (
          // The one accent, on the page's top project only
          <span className="absolute top-5 right-5 size-3 bg-brand" />
        )}
      </div>
    );
  }

  return (
    <div
      ref={frame}
      data-testid="work-preview"
      // the lens only: the ripple covers the screenshot, so softening it underneath is wasted work
      data-hovering={hovering && lensOn}
      className={cn(
        "work-shot relative overflow-hidden border border-black/10 bg-neutral-200",
        className,
      )}
      onPointerEnter={(e) => {
        if (!isMouse(e)) return;
        const p = local(e);
        target.current = { x: p.x, y: p.y };
        setHovering(true);
        ripple.current?.hover(true);
      }}
      onPointerMove={(e) => {
        if (!isMouse(e)) return;
        const p = local(e);
        target.current = { x: p.x, y: p.y };
        ripple.current?.pointer(p.x / p.w, p.y / p.h);
      }}
      onPointerLeave={() => {
        setHovering(false);
        ripple.current?.hover(false);
      }}
    >
      <Image
        src={shot.src}
        alt={shot.alt}
        fill
        sizes={
          featured
            ? "(min-width: 768px) 50vw, 100vw"
            : "(min-width: 768px) 50vw, 100vw"
        }
        className="work-shot-img object-cover"
      />
      {/* Sharp copy shown only inside the lens (visual only) */}
      <div
        ref={lens}
        data-testid="shot-lens"
        data-on={lensOn}
        aria-hidden="true"
        className={cn(
          "absolute inset-0 transition-opacity",
          lensOn && hovering ? "opacity-100" : "opacity-0",
        )}
        style={{ clipPath: "inset(100%)" }}
      >
        <Image
          src={shot.src}
          alt=""
          fill
          sizes="(min-width: 768px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      <span
        ref={square}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 left-0 aspect-square w-[22%] border-2 border-brand transition-opacity",
          lensOn && hovering ? "opacity-100" : "opacity-0",
        )}
      />
      {/* Featured: WebGPU glass ripple, shown while hovered once ready (decorative) */}
      {motion.gpu && (
        <canvas
          ref={canvas}
          data-testid="shot-ripple"
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 size-full transition-opacity duration-500",
            useRipple && hovering ? "opacity-100" : "opacity-0",
          )}
        />
      )}
      {top && (
        <span
          aria-hidden="true"
          className="absolute top-5 right-5 z-10 size-3 bg-brand"
        />
      )}
    </div>
  );
}
