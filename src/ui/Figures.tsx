import { useEffect, useRef, useState, type ReactNode } from "react";
import { number } from "../lib/preferences";
import { t } from "../lib/i18n";
import { SEVERITY_META, type Severity } from "../lib/signals";

/** Signed change with direction glyph + token color + text. Never color alone. */
export function Delta({
  value,
  suffix = "%",
  digits = 2,
  label,
}: {
  value: number | null | undefined;
  suffix?: string;
  digits?: number;
  label?: string;
}) {
  if (value == null || !Number.isFinite(value))
    return <span className="delta delta-flat">{t(label ?? "No comparison")}</span>;
  const dir = value > 0 ? "up" : value < 0 ? "down" : "flat";
  const glyph = dir === "up" ? "▲" : dir === "down" ? "▼" : "◆";
  const text = `${value > 0 ? "+" : value < 0 ? "−" : ""}${number(Math.abs(value), digits, digits)}${suffix === "%" ? " %" : suffix}`;
  return (
    <span className={`delta delta-${dir}`}>
      <span aria-hidden="true">{glyph}</span>
      <span className="sr-only">{t(dir === "up" ? "Up" : dir === "down" ? "Down" : "Unchanged")} </span>
      {text}
      {label && <span className="delta-label"> {t(label)}</span>}
    </span>
  );
}

function prefersReducedMotion() {
  return (
    typeof window === "undefined" || !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Large tabular figure that counts to its new value when it changes (300 ms,
 *  reduced-motion: jumps). The first render shows the value immediately. */
export function HeroNumber({
  value,
  format,
  className,
}: {
  value: number;
  format: (v: number) => string;
  className?: string;
}) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value || prefersReducedMotion()) {
      setShown(value);
      return;
    }
    let frame = 0;
    const t0 = performance.now();
    const step = (time: number) => {
      const k = Math.min(1, (time - t0) / 300),
        eased = 1 - (1 - k) ** 3;
      setShown(start + (value - start) * eased);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span className={`hero-number${className ? ` ${className}` : ""}`}>{format(shown)}</span>;
}

/** Severity/status pill: color + icon + label, always together. */
export function SeverityPill({ severity }: { severity: Severity }) {
  const meta = SEVERITY_META[severity];
  return (
    <span className={`pill pill-solid pill-${severity}`} style={{ ["--pill-color" as string]: `var(${meta.cssVar})` }}>
      <span aria-hidden="true">{meta.icon}</span>
      {t(meta.label)}
    </span>
  );
}
export type Tone = "good" | "warning" | "serious" | "critical" | "neutral";
const TONE_VAR: Record<Tone, string> = {
  good: "--status-good",
  warning: "--status-warning",
  serious: "--status-serious",
  critical: "--status-critical",
  neutral: "--text-secondary",
};
/** Label hierarchy (3.1): severity = solid pill (SeverityPill); track-record verdicts =
 *  `outline`; descriptive states (market temperature bands) = `soft`; families, ids and
 *  markets = plain `Tag`. Every variant keeps color + icon + text. */
export function TonePill({
  tone,
  icon,
  children,
  variant = "soft",
}: {
  tone: Tone;
  icon: string;
  children: ReactNode;
  variant?: "soft" | "outline";
}) {
  return (
    <span
      className={`pill pill-${variant} pill-${tone}`}
      style={{ ["--pill-color" as string]: `var(${TONE_VAR[tone]})` }}
    >
      <span aria-hidden="true">{icon}</span>
      {children}
    </span>
  );
}

/** Inline sparkline (no axes; decorative — the value and date are printed beside it). */
export function Sparkline({ values, width = 84, height = 28 }: { values: number[]; width?: number; height?: number }) {
  const clean = values.filter(Number.isFinite);
  if (clean.length < 2) return null;
  const min = Math.min(...clean),
    max = Math.max(...clean),
    span = max - min || 1,
    pad = 2;
  const step = (width - pad * 2) / (clean.length - 1);
  const d = clean
    .map(
      (v, i) =>
        `${i ? "L" : "M"}${(pad + i * step).toFixed(1)},${(height - pad - ((v - min) / span) * (height - pad * 2)).toFixed(1)}`,
    )
    .join("");
  return (
    <svg
      className="sparkline"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Plain category tag (signal family, market id): text only, no status meaning. */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}
