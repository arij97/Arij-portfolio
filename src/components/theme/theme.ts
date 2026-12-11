// Light and dark themes. The site starts dark (its original look) unless the visitor's system
// asks for light, and remembers a choice made with the toggle.
// How sections flip: each section is tagged with its base tone (.tone-dark or .tone-light); the
// theme swaps the shared colour variables in sections that don't match it (globals.css, Themes).

export type Theme = "light" | "dark";

export const THEME_KEY = "theme";

/** Saved choice first, then the system setting. */
export function initialTheme(saved: string | null, systemLight: boolean): Theme {
  if (saved === "light" || saved === "dark") return saved;
  return systemLight ? "light" : "dark";
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}

/**
 * Runs in <head> before the page draws, so there's no flash of the wrong theme.
 * Kept tiny and dependency-free (it's inlined as text).
 */
export const THEME_SCRIPT = `(function(){try{var s=null;try{s=localStorage.getItem("${THEME_KEY}")}catch(e){}var t=s==="light"||s==="dark"?s:(window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");var r=document.documentElement;r.classList.toggle("dark",t==="dark");r.dataset.theme=t;r.style.colorScheme=t}catch(e){}})()`;
