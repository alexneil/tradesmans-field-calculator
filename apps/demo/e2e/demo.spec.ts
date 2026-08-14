import { expect, test } from "@playwright/test";

test("embedded calculator completes keyboard arithmetic", async ({ page }) => {
  await page.goto("./");
  const calculator = page.getByRole("region", { name: "Tradesman’s Field Calculator" }).first();
  await calculator.focus();
  await page.keyboard.type("12+8");
  await page.keyboard.press("Enter");
  await expect(calculator.locator(".tfc-display__value")).toHaveText("20");
});

test("Enter evaluates after clicking keypad buttons", async ({ page }) => {
  await page.goto("./");
  const calculator = page.getByRole("region", { name: "Tradesman’s Field Calculator" }).first();
  await calculator.getByRole("button", { name: "2", exact: true }).click();
  await calculator.getByRole("button", { name: "Add" }).click();
  await calculator.getByRole("button", { name: "3", exact: true }).click();
  await page.keyboard.press("Enter");
  await expect(calculator.locator(".tfc-display__value")).toHaveText("5");
});

test("all tools are reachable with keyboard navigation", async ({ page }) => {
  await page.goto("./");
  const tabs = page.getByRole("tablist", { name: "Calculator tools" }).first();
  await tabs.getByRole("tab", { name: "Calculator" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Triangle" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(tabs.getByRole("tab", { name: "Convert" })).toBeFocused();
});

test("floating variant opens and stays inside the viewport", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Open field calculator" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width + 1);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport!.height + 1);
});

test("floating variant accepts keyboard input immediately after opening", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Open field calculator" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Close field calculator" })).toBeFocused();
  await page.keyboard.press("7");
  await expect(dialog.locator(".tfc-display__value")).toHaveText("7");
});
