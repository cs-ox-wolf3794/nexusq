// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SeverityPill, TonePill, Delta } from "../ui/Figures";
import { SEVERITY_META, type Severity } from "../lib/signals";

describe("severity never relies on color alone", () => {
  it.each(Object.keys(SEVERITY_META) as Severity[])("%s pill renders color + icon + label", (severity) => {
    const { container } = render(<SeverityPill severity={severity} />);
    const pill = container.querySelector(".pill") as HTMLElement;
    const meta = SEVERITY_META[severity];
    expect(pill.style.getPropertyValue("--pill-color")).toBe(`var(${meta.cssVar})`);
    const icon = pill.querySelector('[aria-hidden="true"]');
    expect(icon?.textContent).toBe(meta.icon);
    expect(pill.textContent).toContain(meta.label);
  });

  it("icons differ between severities, so grayscale still distinguishes them", () => {
    const icons = Object.values(SEVERITY_META).map((m) => m.icon);
    expect(new Set(icons).size).toBe(icons.length);
  });

  it("tone pills carry a token color, an icon and text", () => {
    const { container } = render(
      <TonePill tone="warning" icon="◆">
        Mixed
      </TonePill>,
    );
    const pill = container.querySelector(".pill") as HTMLElement;
    expect(pill.style.getPropertyValue("--pill-color")).toBe("var(--status-warning)");
    expect(pill.textContent).toContain("◆");
    expect(pill.textContent).toContain("Mixed");
  });

  it("deltas pair direction glyph with screen-reader text", () => {
    const { container } = render(
      <>
        <Delta value={-0.0123} />
        <Delta value={0.02} />
        <Delta value={null} />
      </>,
    );
    const [down, up, none] = container.querySelectorAll(".delta");
    expect(down.className).toContain("delta-down");
    expect(down.textContent).toMatch(/▼.*Down/);
    expect(up.textContent).toMatch(/▲.*Up/);
    expect(none.textContent).toBe("No comparison");
  });
});
