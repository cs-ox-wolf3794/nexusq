// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Tabs, TabPanel } from "../ui/Tabs";
import { FilterChips } from "../ui/FilterChips";
import { SeverityPill, Tag, TonePill } from "../ui/Figures";
import { parseUrlState, serializeUrlState } from "../app/useUrlState";
import { workspaceHash } from "../lib/workspace";

describe("3.1 URL state: filters and sheet tabs", () => {
  it("round-trips the market group, alert filters and sheet tab", () => {
    const markets = parseUrlState("#page=markets&view=overview&group=fx&asset=WTI&tab=exposure");
    expect(markets).toMatchObject({ group: "fx", tab: "exposure" });
    expect(parseUrlState(serializeUrlState(markets))).toEqual(markets);
    const alerts = parseUrlState("#page=alerts&view=inbox&af=extreme,dislocation,extreme");
    expect(alerts.alertFilter).toEqual(["extreme", "dislocation"]);
    expect(serializeUrlState(alerts)).toContain("af=extreme,dislocation");
  });

  it("drops screen-scoped keys when the screen changes", () => {
    expect(parseUrlState("#page=today&group=fx&af=extreme&tab=state")).toMatchObject({
      group: "",
      alertFilter: [],
      tab: "",
    });
    const hash = workspaceHash("#page=markets&view=overview&group=fx&asset=WTI&tab=state", {
      page: "alerts",
      view: "inbox",
    });
    expect(hash).not.toMatch(/group=|tab=|asset=/);
    const closeSheet = workspaceHash("#page=markets&view=overview&group=fx&asset=WTI&tab=state", {
      page: "markets",
      view: "overview",
    });
    expect(closeSheet).toContain("group=fx");
    expect(closeSheet).not.toContain("tab=");
  });

  it("rejects malformed filter tokens", () => {
    expect(parseUrlState("#page=alerts&af=<x>,EXTREME,ok-token").alertFilter).toEqual(["ok-token"]);
    expect(parseUrlState("#page=markets&view=overview&group=../x").group).toBe("");
  });
});

function TabsHarness() {
  const [v, setV] = useState("a");
  const items = [
    { id: "a", label: "Signals", count: 3 },
    { id: "b", label: "Market state" },
    { id: "c", label: "Exposure" },
  ];
  return (
    <>
      <Tabs idBase="t" label="Market details" items={items} value={v} onChange={setV} />
      {items.map((i) => (
        <TabPanel key={i.id} idBase="t" id={i.id} active={v === i.id}>
          panel {i.id}
        </TabPanel>
      ))}
    </>
  );
}

describe("Tabs", () => {
  it("links tabs to panels and only renders the active panel", () => {
    render(<TabsHarness />);
    const tab = screen.getByRole("tab", { name: /Signals/ });
    expect(tab.getAttribute("aria-controls")).toBe("t-panel-a");
    expect(screen.getByRole("tabpanel").textContent).toBe("panel a");
  });
  it("moves with arrows, Home and End", () => {
    render(<TabsHarness />);
    fireEvent.keyDown(screen.getByRole("tab", { name: /Signals/ }), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Exposure" }).getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement?.textContent).toBe("Exposure");
    fireEvent.keyDown(document.activeElement!, { key: "Home" });
    expect(screen.getByRole("tabpanel").textContent).toBe("panel a");
  });
});

describe("FilterChips", () => {
  it("multi-select toggles with an All chip that clears", () => {
    let value: string[] = ["extreme"];
    const { rerender } = render(
      <FilterChips
        label="Severity"
        options={[
          { id: "extreme", label: "Extreme", count: 2 },
          { id: "watch", label: "Watch", count: 0 },
        ]}
        selected={value}
        onChange={(v) => (value = v)}
        clearLabel="All"
      />,
    );
    expect(screen.getByRole("button", { name: /Extreme/ }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "All" }).getAttribute("aria-pressed")).toBe("false");
    expect((screen.getByRole("button", { name: /Watch/ }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /Extreme/ }));
    expect(value).toEqual([]);
    rerender(
      <FilterChips
        label="Severity"
        options={[{ id: "extreme", label: "Extreme", count: 2 }]}
        selected={["extreme"]}
        onChange={(v) => (value = v)}
        clearLabel="All"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expect(value).toEqual([]);
  });
  it("single-select always keeps exactly one choice", () => {
    let value: string[] = ["energy"];
    render(
      <FilterChips
        label="Market group"
        options={[
          { id: "energy", label: "Energy" },
          { id: "fx", label: "FX" },
        ]}
        selected={value}
        onChange={(v) => (value = v)}
        single
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "FX" }));
    expect(value).toEqual(["fx"]);
  });
});

describe("label hierarchy", () => {
  it("renders severity solid, track records outlined, states soft and families as plain tags", () => {
    const { container } = render(
      <>
        <SeverityPill severity="extreme" />
        <TonePill tone="neutral" icon="…" variant="outline">
          Track record pending
        </TonePill>
        <TonePill tone="warning" icon="◆">
          Mixed
        </TonePill>
        <Tag>Momentum</Tag>
      </>,
    );
    const [sev, trust, state] = container.querySelectorAll(".pill");
    expect(sev.className).toContain("pill-solid");
    expect(trust.className).toContain("pill-outline");
    expect(state.className).toContain("pill-soft");
    expect(container.querySelector(".tag")?.className).toBe("tag");
    for (const pill of [sev, trust, state])
      expect(pill.querySelector('[aria-hidden="true"]')?.textContent).toBeTruthy();
  });
});
