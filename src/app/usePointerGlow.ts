import { useEffect } from "react";

/** Cursor-following glow on `.glow` surfaces (cards and tiles, never charts). One
 *  delegated listener, at most one style write per frame; off for touch, coarse pointers
 *  and reduced motion. Purely decorative: no layout, no data marks. */
export function usePointerGlow() {
  useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    let last: PointerEvent | null = null;
    const paint = () => {
      frame = 0;
      const e = last;
      if (!e) return;
      const el = (e.target as Element | null)?.closest?.(".glow") as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    const onMove = (e: PointerEvent) => {
      last = e;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const attach = () => {
      document.removeEventListener("pointermove", onMove);
      if (query.matches) document.addEventListener("pointermove", onMove, { passive: true });
    };
    attach();
    query.addEventListener("change", attach);
    return () => {
      document.removeEventListener("pointermove", onMove);
      query.removeEventListener("change", attach);
      cancelAnimationFrame(frame);
    };
  }, []);
}
