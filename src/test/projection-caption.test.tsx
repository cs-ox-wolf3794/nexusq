// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Series } from "../lib/data";

vi.mock("../components/EChart", () => ({ EChart: () => <div data-testid="chart" /> }));
vi.mock("../components/useTheme", () => ({
  readTokens: (names: string[]) => Object.fromEntries(names.map((n) => [n, "#000"])),
}));
const { OverlayChart } = await import("../components/OverlayChart");

const series = {
  id: "BRENT",
  name: "Brent crude",
  unit: "USD/bbl",
  source: "FRED",
  category: "energy",
  frequency: "daily",
  points: [
    ["2026-01-02", 80],
    ["2026-01-05", 81],
  ],
} as unknown as Series;
const item = { series, points: series.points, color: "--series-1" };

describe("projection views", () => {
  it("always caption fans as P10–P90 and not investment advice", () => {
    const fan: [string, number, number, number, number, number][] = [["2026-02-01", 70, 75, 80, 85, 90]];
    const { container } = render(
      <OverlayChart
        items={[item]}
        transform="raw"
        themeMode="dark"
        projections={[{ name: "Brent crude", color: "--series-1", fan, sourceLabel: "model P50" }]}
      />,
    );
    const text = container.textContent ?? "";
    expect(text).toContain("P10-P90");
    expect(text).toContain("not investment advice");
  });

  it("omit the projection caption when no projection is drawn", () => {
    const { container } = render(<OverlayChart items={[item]} transform="raw" themeMode="dark" projections={[]} />);
    expect(container.textContent).not.toContain("investment advice");
  });
});
