// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { WorkspaceTabs } from "../components/WorkspaceUI";

function Harness() {
  const [view, setView] = useState("explain");
  return <WorkspaceTabs page="companies" value={view} onChange={setView} />;
}

describe("workspace tabs", () => {
  it("follow the ARIA tabs pattern with roving tabindex", () => {
    render(<Harness />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(4);
    expect(tabs.map((t) => t.getAttribute("tabindex"))).toEqual(["0", "-1", "-1", "-1"]);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    expect(tabs[0].getAttribute("aria-controls")).toBe("panel-companies-explain");
  });

  it("move selection and focus with arrow, Home and End keys (wrapping)", () => {
    render(<Harness />);
    const tab = (name: string) => screen.getByRole("tab", { name });
    fireEvent.keyDown(tab("Explain a move"), { key: "ArrowRight" });
    expect(tab("Find companies").getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tab("Find companies"));
    fireEvent.keyDown(tab("Find companies"), { key: "End" });
    expect(tab("Evidence & coverage").getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(tab("Evidence & coverage"), { key: "ArrowRight" });
    expect(tab("Explain a move").getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(tab("Explain a move"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(tab("Evidence & coverage"));
    fireEvent.keyDown(tab("Evidence & coverage"), { key: "Home" });
    expect(tab("Explain a move").getAttribute("tabindex")).toBe("0");
  });
});
