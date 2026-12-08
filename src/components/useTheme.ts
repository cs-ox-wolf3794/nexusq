import { useCallback, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";

/** 3.0 default: dark, unless the user chose a theme (stored by every earlier version
 *  too, so returning users keep theirs). index.html stamps the same rule before first
 *  paint, so there is no light flash. */
export function initialTheme(): ThemeMode {
  let saved: string | null = null;
  try { saved = localStorage.getItem("nexusq-theme"); } catch { /* storage blocked: default */ }
  return saved === "light" ? "light" : "dark";
}

export function useTheme(): { mode: ThemeMode; toggle: () => void; setMode: (mode: ThemeMode) => void } {
  const [mode, setMode] = useState<ThemeMode>(initialTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", mode);
    // Browser chrome (address bar, PWA title bar) follows the page background token.
    const page = getComputedStyle(document.documentElement).getPropertyValue("--page").trim();
    if (page) document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", page));
    try { localStorage.setItem("nexusq-theme", mode); } catch { /* Theme still applies for this session. */ }
  }, [mode]);

  const toggle = useCallback(() => setMode((m) => (m === "dark" ? "light" : "dark")), []);
  return { mode, toggle, setMode };
}

/** Read the current values of CSS custom properties (post data-theme stamp). */
export function readTokens(names: string[]): Record<string, string> {
  const cs = getComputedStyle(document.documentElement);
  const out: Record<string, string> = {};
  for (const n of names) out[n] = cs.getPropertyValue(n).trim();
  return out;
}
