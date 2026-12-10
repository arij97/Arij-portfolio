import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Small triangle mark, fixed top-left. Its center sits at LOGO_CENTER (32px) so the
 * intro triangle lands on it at the end of the scroll handoff.
 */
export function SiteLogo({ visible }: { visible: boolean }) {
  return (
    <Link
      href="/"
      aria-label="Arij Ben Hammadi, home"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      className={cn(
        "fixed top-5 left-5 z-30 flex size-6 items-center justify-center transition-opacity duration-300",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <svg viewBox="0 0 24 21" className="w-6 overflow-visible" aria-hidden>
        <polygon points="12,0.75 23.25,20.25 0.75,20.25" fill="#000" stroke="#fff" strokeWidth="1.25" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}
