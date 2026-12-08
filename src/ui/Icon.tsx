/** Inline stroke icons (24-unit grid, currentColor). Decorative by default: every
 *  use sits next to a visible text label or an aria-label on its control. */
const PATHS = {
  today: "M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z",
  markets: "M4 19.5h16M6.5 16l3.5-4.5 3 2.5 4.5-6.5M15.5 7.5h2.5V10",
  companies: "M5 20.5V7.5l6-3v16M11 9.5h8v11M8 9h.01M8 12.5h.01M8 16h.01M14.5 13h1.5M14.5 16.5h1.5M3.5 20.5h17",
  alerts: "M12 4a5 5 0 0 0-5 5v3.5L5.5 15.5h13L17 12.5V9a5 5 0 0 0-5-5ZM10 18.5a2 2 0 0 0 4 0",
  me: "M12 12a3.75 3.75 0 1 0 0-7.5A3.75 3.75 0 0 0 12 12ZM5 20a7 7 0 0 1 14 0",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20",
  close: "M6 6l12 12M18 6 6 18",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5.5M12 7.75v.01",
  chevron: "m9 6 6 6-6 6",
  plus: "M12 5v14M5 12h14",
  check: "m5 12.5 4.5 4.5L19 7.5",
  star: "m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6Z",
  compare: "M4 17.5 9 11l3.5 3 7.5-9.5M4 7.5h4M16 17.5h4",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={`icon${className ? ` ${className}` : ""}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={PATHS[name]}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={name === "star" ? "currentColor" : "none"}
        fillOpacity={name === "star" ? 0.18 : undefined}
      />
    </svg>
  );
}
