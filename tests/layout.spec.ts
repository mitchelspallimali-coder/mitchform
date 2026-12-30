import { test, expect } from "@playwright/test";
test("layout", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  await expect(page.getByText("Choose files")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 950 });
    const choices = page.locator(
      "main > div:first-child > #tools:first-child a",
    );
    await expect(choices).toHaveCount(6);
    await expect(choices.last()).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: testInfo.outputPath(width + ".png") });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await page.keyboard.press("Tab");
  await expect(page.locator("header .logo")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished)),
  );
  await page.screenshot({ path: testInfo.outputPath("dark.png") });
  expect(errors).toEqual([]);
});

test("choose a tool before uploading on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 750 });
  await page.goto("/");
  const picker = page.getByRole("region", { name: "All tools" });
  const resizer = picker.getByRole("link", { name: "Signature Resizer" });
  await resizer.click();
  await expect(resizer).toHaveAttribute("aria-current", "page");
  await expect(page.locator("#preset")).toHaveValue("Signature 10–20 KB");
  await expect(
    page.getByRole("button", { name: "Choose files" }),
  ).toBeInViewport();
  await page.goBack();
  await expect(picker).toBeInViewport({ ratio: 1 });
});
