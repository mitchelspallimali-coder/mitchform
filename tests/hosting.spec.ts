import { test, expect } from "@playwright/test";
import { guides, info, tools } from "../src/content.js";

test("all static routes open directly and survive refresh", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(90_000);
  const problems: string[] = [];
  const origin = new URL(baseURL!).origin;
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (
      response.status() >= 400 ||
      (url.protocol.startsWith("http") && url.origin !== origin)
    )
      problems.push(response.status() + " " + url.pathname);
  });
  page.on("requestfailed", (req) => {
    if (req.failure()?.errorText !== "net::ERR_ABORTED")
      problems.push(req.url());
  });
  for (const [slug, title] of [
    ["", "Get your documents application-ready."],
    ...tools,
    ...guides,
    ...info,
  ]) {
    const path = "/" + slug;
    const response = await page.goto(path);
    expect(response?.ok(), path).toBe(true);
    await expect(page.locator("h1:visible")).toHaveText(title);
    await expect(page).toHaveTitle(title + " | MitchForm");
    const refreshed = await page.reload();
    expect(refreshed?.ok(), path).toBe(true);
    await expect(page.locator("h1:visible")).toHaveText(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /.+/,
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      title + " | MitchForm",
    );
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((img) => img.decode()));
    });
  }
  expect(problems).toEqual([]);
});
