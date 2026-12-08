import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ROUTES: [string, string][] = [
  ["today", "#page=today"],
  ["markets", "#page=markets&view=overview"],
  ["compare", "#page=markets&view=compare"],
  ["asset-sheet", "#page=markets&view=overview&asset=BRENT"],
  ["companies", "#page=companies&view=explain"],
  ["alerts", "#page=alerts&view=inbox"],
  ["track-record", "#page=alerts&view=validation"],
  ["me", "#page=me&view=overview"],
  ["data-status", "#page=me&view=status"],
  ["methods", "#page=me&view=methods"],
];

test.beforeEach(async ({ page }, info) => {
  const theme = info.project.metadata.theme as string;
  await page.addInitScript((t) => {
    try {
      localStorage.setItem("nexusq-theme", t);
    } catch {
      /* blocked */
    }
  }, theme);
});

async function open(page: Page, hash: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("./" + hash);
  await expect(page.locator(".primary-nav")).toBeVisible();
  // The verified snapshot has loaded once the status control leaves its loading state.
  await expect(page.locator(".status-loading")).toHaveCount(0, { timeout: 20_000 });
  await page.waitForLoadState("networkidle");
  return errors;
}

for (const [name, hash] of ROUTES) {
  test(`${name}: renders, no horizontal scroll, no serious a11y violations`, async ({ page }, info) => {
    const errors = await open(page, hash);
    const [scrollWidth, innerWidth] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      window.innerWidth,
    ]);
    expect(scrollWidth, "page must never scroll horizontally").toBeLessThanOrEqual(innerWidth);
    await expect(page.locator("html")).toHaveAttribute("data-theme", info.project.metadata.theme as string);
    await info.attach(`${name}.png`, { body: await page.screenshot(), contentType: "image/png" });

    const axe = await new AxeBuilder({ page }).exclude("canvas").analyze();
    const serious = axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(
      serious.map(
        (v) =>
          `${v.id}: ${v.help} (${v.nodes
            .slice(0, 3)
            .map((n) => n.target.join(" "))
            .join(" | ")})`,
      ),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("pre-3.0 links open the equivalent view", async ({ page }) => {
  await open(page, "#s=BRENT,XLE&t=index");
  await expect(page.getByRole("tab", { name: "Compare" })).toHaveAttribute("aria-selected", "true");
  await open(page, "#page=methodology");
  await expect(page.getByRole("tab", { name: "Methods" })).toHaveAttribute("aria-selected", "true");
  await open(page, "#page=dashboard&view=validation");
  await expect(page.getByRole("tab", { name: "Track record" })).toHaveAttribute("aria-selected", "true");
});

test("primary navigation reaches every workspace", async ({ page }) => {
  await open(page, "#page=today");
  for (const label of ["Markets", "Companies", "Alerts", "Me", "Today"]) {
    await page
      .locator(".primary-nav")
      .getByRole("button", { name: new RegExp(`^${label}`) })
      .click();
    await expect(page.locator(".primary-nav [aria-current=page]")).toContainText(label);
  }
});

test("asset sheet opens from the market list and closes back to it", async ({ page }) => {
  await open(page, "#page=markets&view=overview");
  await page.locator(".market-row", { hasText: "Brent crude" }).first().click();
  const sheet = page.locator("dialog.asset-sheet[open]");
  await expect(sheet).toBeVisible();
  await expect(page).toHaveURL(/asset=BRENT/);
  await expect(page.locator("dialog[open]")).toContainText("not investment advice");
  await page.keyboard.press("Escape");
  await expect(page).not.toHaveURL(/asset=/);
});

test("PWA: manifest is installable and the service worker is published", async ({ request }) => {
  const manifest = await (await request.get("./manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url.startsWith(".")).toBe(true);
  const sizes = manifest.icons
    .filter((i: { type: string }) => i.type === "image/png")
    .map((i: { sizes: string; purpose: string }) => `${i.sizes}:${i.purpose}`);
  expect(sizes).toEqual(expect.arrayContaining(["192x192:any", "512x512:any", "512x512:maskable"]));
  for (const icon of manifest.icons) expect((await request.get("./" + icon.src)).ok()).toBe(true);
  const sw = await request.get("./sw.js");
  expect(sw.ok()).toBe(true);
  expect(await sw.text()).toContain("index.html");
});

// 3.1: pages stay compact. Budgets are in viewport heights at the project's width and
// leave headroom for normal day-to-day data variation; a breach means layout regressed.
const LENGTH_BUDGET: [string, string, number, number][] = [
  ["today", "#page=today", 4.5, 4],
  ["markets", "#page=markets&view=overview", 2.5, 2],
  ["asset-sheet", "#page=markets&view=overview&asset=BRENT", 2.5, 2],
];
for (const [name, hash, phone, desktop] of LENGTH_BUDGET) {
  test(`${name}: page length stays within budget`, async ({ page }) => {
    await open(page, hash);
    const [height, viewport, width] = await page.evaluate(() => [
      document.documentElement.scrollHeight,
      innerHeight,
      innerWidth,
    ]);
    expect(height / viewport).toBeLessThanOrEqual(width < 500 ? phone : desktop);
  });
}

test("markets: group filter narrows the list and is kept in the link", async ({ page }) => {
  await open(page, "#page=markets&view=overview");
  const groups = page.locator(".market-group");
  await expect(groups).toHaveCount(1);
  await page.getByRole("group", { name: "Market group" }).getByRole("button", { name: /^FX/ }).click();
  await expect(page).toHaveURL(/group=fx/);
  await expect(groups.first()).toContainText("USD per EUR");
  await page.getByRole("group", { name: "Market group" }).getByRole("button", { name: /^All/ }).click();
  await expect(groups).toHaveCount(5);
});

test("markets: the list fills the content width on desktop (3.1.1)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "#page=markets&view=overview");
  const fill = await page.evaluate(() => {
    const list = document.querySelector(".market-group")!.getBoundingClientRect().width;
    const lane = document.querySelector(".sticky-filters")!.getBoundingClientRect().width;
    return list / lane;
  });
  expect(fill).toBeGreaterThan(0.85);
  await expect(page.locator(".market-head")).toBeVisible();
  await expect(page.locator(".market-row-range").first()).toBeVisible();
});

test("alerts: severity and family filters combine and survive a reload", async ({ page }) => {
  await open(page, "#page=alerts&view=inbox");
  const rows = page.locator(".signal-row");
  const total = await rows.count();
  test.skip(total === 0, "no active signals in this snapshot");
  const firstFamily = page
    .getByRole("group", { name: "Signal family" })
    .getByRole("button")
    .filter({ hasNot: page.locator("[disabled]") })
    .first();
  await firstFamily.click();
  await expect(page).toHaveURL(/af=/);
  const filtered = await rows.count();
  expect(filtered).toBeGreaterThan(0);
  expect(filtered).toBeLessThanOrEqual(total);
  await page.reload();
  await expect(rows).toHaveCount(filtered);
  await rows.first().locator("summary").click();
  await expect(rows.first().locator(".signal-row-body")).toBeVisible();
});

test("asset sheet: tabs switch by keyboard and the tab is kept in the link", async ({ page }) => {
  await open(page, "#page=markets&view=overview&asset=BRENT");
  const signalsTab = page.getByRole("tab", { name: /^Signals/ });
  await signalsTab.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Market state" })).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/tab=state/);
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Exposure" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#equity-impact")).toBeVisible({ timeout: 20_000 });
});
