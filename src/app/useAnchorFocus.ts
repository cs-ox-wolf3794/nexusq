import { useEffect, type DependencyList } from "react";

/** After navigation, move focus (and scroll) to the requested anchor once it is
 *  rendered and visible. Workspaces mount lazily, so wait for the DOM to settle. */
export function useAnchorFocus(anchor: string, clear: (value: string) => void, deps: DependencyList) {
  useEffect(() => {
    if (!anchor) return;
    const focusTarget = () => {
      const target = document.getElementById(anchor);
      if (!target || target.closest("[hidden]")) return false;
      if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start", behavior: "instant" });
      clear("");
      return true;
    };
    const frame = requestAnimationFrame(() => {
      focusTarget();
    });
    const root = document.getElementById("workspace-heading");
    const observer = new MutationObserver(() => {
      if (focusTarget()) observer.disconnect();
    });
    if (root) observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    const giveUp = window.setTimeout(() => {
      observer.disconnect();
      clear("");
    }, 4000);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      clearTimeout(giveUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, ...deps]);
}
