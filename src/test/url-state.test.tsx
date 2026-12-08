// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { parseUrlState, serializeUrlState, useUrlState } from "../app/useUrlState";

afterEach(() => window.history.replaceState(null, "", "#"));

describe("URL state", () => {
  it("round-trips every shareable field", () => {
    const hash =
      "#s=BRENT,WTI,XLE&t=zscore&w=5&p=0&page=markets&view=overview&company=EQNR.OL&horizon=5&event=2026-11-02&asset=WTI";
    const state = parseUrlState(hash);
    expect(state).toMatchObject({
      selected: ["BRENT", "WTI", "XLE"],
      transform: "zscore",
      rangeYears: 5,
      projectionOn: false,
      company: "EQNR.OL",
      horizon: 5,
      event: "2026-11-02",
    });
    expect(state.route).toEqual({ page: "markets", view: "overview", asset: "WTI" });
    expect(parseUrlState(serializeUrlState(state))).toEqual(state);
    expect(serializeUrlState(state)).toContain("s=BRENT,WTI,XLE");
  });

  it("opens the equivalent 3.0 view for pre-3.0 links", () => {
    expect(parseUrlState("#s=BRENT,XLE&t=index").route).toEqual({ page: "markets", view: "compare" });
    expect(parseUrlState("#page=methodology").route).toEqual({ page: "me", view: "methods" });
    expect(parseUrlState("#page=home").route.page).toBe("today");
    expect(parseUrlState("#page=nexsi&view=screen").route).toEqual({ page: "companies", view: "screen" });
    expect(parseUrlState("#page=dashboard&view=validation").route).toEqual({ page: "alerts", view: "validation" });
  });

  it("rejects hostile values instead of passing them through", () => {
    const s = parseUrlState("#s=<script>,BRENT&t=evil&w=99&company=%3Cimg%3E&event=yesterday&asset=../x");
    expect(s.selected).toEqual(["BRENT"]);
    expect(s.transform).toBe("index");
    expect(s.rangeYears).toBe(3);
    expect(s.company).toBe("NVDA");
    expect(s.event).toBe("");
  });

  it("navigate pushes a history entry and Back restores the previous view", () => {
    window.history.replaceState(null, "", "#page=today");
    const { result } = renderHook(() => useUrlState());
    act(() => result.current.navigate({ page: "markets", view: "overview", asset: "BRENT" }));
    expect(window.location.hash).toContain("asset=BRENT");
    expect(result.current.state.route).toEqual({ page: "markets", view: "overview", asset: "BRENT" });

    act(() => {
      window.history.replaceState(null, "", "#page=alerts&view=inbox");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current.state.route).toEqual({ page: "alerts", view: "inbox" });
  });

  it("keeps each surviving series on its color slot when the selection changes", () => {
    window.history.replaceState(null, "", "#s=BRENT,XLE,ICLN&page=markets&view=compare");
    const { result } = renderHook(() => useUrlState());
    const before = result.current.slots.get("ICLN");
    act(() => result.current.toggleSeries("XLE"));
    expect(result.current.state.selected).toEqual(["BRENT", "ICLN"]);
    expect(result.current.slots.get("ICLN")).toBe(before);
  });
});
