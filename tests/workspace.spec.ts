import { test, expect, type Page } from "@playwright/test";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";
import { tools, info, guides } from "../src/content.js";
async function fixture(page: Page, kind = "noise") {
  const base = await page.evaluate((kind) => {
    const c = document.createElement("canvas");
    c.width = 720;
    c.height = 480;
    const ctx = c.getContext("2d")!;
    if (kind === "noise") {
      const img = ctx.createImageData(c.width, c.height);
      let n = 213;
      for (let i = 0; i < img.data.length; i += 4) {
        for (let k = 0; k < 3; k++) {
          n = (n * 16807) % 2147483647;
          img.data[i + k] = n % 256;
        }
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    } else {
      if (kind === "ink") {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 720, 480);
      }
      ctx.fillStyle = "#15255d";
      ctx.fillRect(110, 160, 500, 130);
    }
    return c.toDataURL().split(",")[1];
  }, kind);
  return {
    name: "sample-private.png",
    mimeType: "image/png",
    buffer: Buffer.from(base, "base64"),
  };
}
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function download(page: Page, name = "Download") {
  const pending = page.waitForEvent("download");
  await button(page, name).click();
  const d = await pending;
  return { name: d.suggestedFilename(), bytes: await readFile(await d.path()) };
}
test("paste, crop, keyboard adjustment, per-file settings and drag and drop", async ({
  page,
}) => {
  const data = (await fixture(page, "alpha")).buffer.toString("base64");
  for (const method of ["paste", "drop"]) {
    await page.evaluate(
      ({ method, data }) => {
        const dt = new DataTransfer();
        dt.items.add(
          new File(
            [Uint8Array.from(atob(data), (c) => c.charCodeAt(0))],
            method + ".png",
            { type: "image/png" },
          ),
        );
        if (method === "paste")
          window.dispatchEvent(
            new ClipboardEvent("paste", { clipboardData: dt }),
          );
        else
          document
            .querySelector(".panel")!
            .dispatchEvent(
              new DragEvent("drop", {
                dataTransfer: dt,
                bubbles: true,
                cancelable: true,
              }),
            );
      },
      { method, data },
    );
    await expect(page.getByText(method + ".png")).toBeVisible();
  }
  await button(page, "Edit").click();
  await expect(page.locator(".ReactCrop img")).toBeVisible();
  await page.locator(".editor select").selectOption("Square");
  const crop = page.locator(".ReactCrop__crop-selection");
  await crop.focus();
  await page.keyboard.press("ArrowRight");
  await button(page, "Apply changes").click();
  await expect(page.locator(".comparison")).toContainText("480 × 480");
  await page.getByLabel("Width", { exact: true }).fill("260");
  await page.getByText("paste.png").click();
  await expect(page.getByLabel("Width", { exact: true })).toHaveValue("");
  await page.getByLabel("Width", { exact: true }).fill("300");
  await button(page, "Apply requirements to all").click();
  await page.getByText("drop.png").click();
  await expect(page.getByLabel("Width", { exact: true })).toHaveValue("300");
  await button(page, "Remove drop.png").click();
  await expect(page.getByText("drop.png")).toHaveCount(0);
});
test("cancel batch and keep original files", async ({ page }) => {
  const file = await fixture(page);
  await page.locator("input[type=file]").setInputFiles(Array(6).fill(file));
  await button(page, "Fix All").click();
  await button(page, "Cancel").click();
  await expect(page.getByText(/Stopped/)).toBeVisible();
  await expect(page.locator(".file")).toHaveCount(6);
});
test("JPEG EXIF orientation, content sniffing and automatic reduction", async ({
  page,
}) => {
  const base = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 600;
    c.height = 400;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "blue";
    ctx.fillRect(0, 0, 300, 400);
    ctx.fillStyle = "yellow";
    ctx.fillRect(300, 0, 300, 400);
    return c.toDataURL("image/jpeg").split(",")[1];
  });
  const jpg = Buffer.from(base, "base64");
  const tag = Buffer.from(
    "ffe1002245786966000049492a0008000000010012010300010000000600000000000000",
    "hex",
  );
  await page.locator("#preset").selectOption("Custom requirements");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "rotated.png",
      mimeType: "image/png",
      buffer: Buffer.concat([jpg.subarray(0, 2), tag, jpg.subarray(2)]),
    });
  await expect(page.locator(".filepick")).toContainText("400 × 600 px · JPG");
  await page.getByLabel("Max file size").fill("1");
  await page.getByText("Advanced options").click();
  await page.getByLabel("Allow smaller dimensions").check();
  await button(page, "Fix Document").click();
  await expect(page.getByText("Ready to upload")).toBeVisible();
  const out = await download(page);
  expect(out.bytes.length).toBeLessThanOrEqual(1024);
  expect(out.name).toBe("rotated-ready.jpg");
});
const faults: string[] = [];
test.beforeEach(async ({ page }) => {
  faults.length = 0;
  page.on("pageerror", (e) => faults.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") faults.push(m.text());
  });
  await page.goto("/");
  await expect(button(page, "Choose files")).toBeVisible();
});
test.afterEach(() => expect(faults).toEqual([]));
test("compress, resize, convert and validate private batch ZIP", async ({
  page,
}, testInfo) => {
  const file = await fixture(page);
  const network: string[] = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) network.push(r.method() + " " + r.url());
  });
  page.on("websocket", (s) =>
    s.on("framesent", (m) => network.push(String(m.payload))),
  );
  await page.getByLabel("Width", { exact: true }).fill("400");
  await page.getByLabel("Height", { exact: true }).fill("300");
  await page.locator("input[type=file]").setInputFiles([file, file]);
  await button(page, "Fix All").click();
  await expect(page.getByText("2 of 2 ready")).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("batch.png"),
    fullPage: false,
  });
  const out = await download(page);
  expect(out.bytes.length).toBeGreaterThanOrEqual(20480);
  expect(out.bytes.length).toBeLessThanOrEqual(51200);
  expect(out.bytes[0]).toBe(255);
  const dims = await page.evaluate(async (data) => {
    const b = await createImageBitmap(
      await (await fetch("data:image/jpeg;base64," + data)).blob(),
    );
    return [b.width, b.height];
  }, out.bytes.toString("base64"));
  expect(dims).toEqual([400, 300]);
  const zip = await JSZip.loadAsync(
    (await download(page, "Download ZIP")).bytes,
    { checkCRC32: true },
  );
  expect(Object.keys(zip.files)).toEqual([
    "sample-private-ready.jpg",
    "sample-private-ready-2.jpg",
  ]);
  expect(network).toEqual([]);
  await button(page, "Clear All Files").click();
  await page.locator("dialog[open] .primary").click();
  await expect(button(page, "Choose files")).toBeVisible();
});
test("transparent PNG and WebP, JPG matte, impossible sizes and corrupt input", async ({
  page,
}) => {
  await page.locator("#preset").selectOption("Custom requirements");
  const file = await fixture(page, "alpha");
  await page
    .locator("input[type=file]")
    .setInputFiles([
      { ...file, buffer: Buffer.from("this is not a PNG") },
      file,
    ]);
  await expect(page.getByRole("alert")).toContainText("Invalid or damaged");
  await page.getByLabel("Width", { exact: true }).fill("360");
  for (const format of ["PNG", "WebP", "JPG"]) {
    await button(page, format).click();
    await button(page, "Fix Document").click();
    const output = await download(page);
    const sample = await page.evaluate(async (data) => {
      const img = await createImageBitmap(
        await (
          await fetch("data:application/octet-stream;base64," + data)
        ).blob(),
      );
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      return [img.width, img.height, ...ctx.getImageData(1, 1, 1, 1).data];
    }, output.bytes.toString("base64"));
    expect(sample.slice(0, 2)).toEqual([360, 240]);
    if (format === "JPG") expect(sample.slice(2)).toEqual([255, 255, 255, 255]);
    else expect(sample[5]).toBe(0);
  }
  await page.getByLabel("Max file size").fill("0.01");
  await button(page, "Fix Document").click();
  await expect(page.getByText("Cannot process")).toBeVisible();
  await expect(button(page, "Download")).toHaveCount(0);
  await page.getByLabel("Min file size").fill("50");
  await expect(page.locator(".settings")).toContainText("maximum must allow");
});
test("signature margins, manual crop and editing on mobile", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await button(page, "Signature").click();
  await page
    .locator("input[type=file]")
    .setInputFiles(await fixture(page, "ink"));
  await button(page, "Edit").click();
  await expect(page.locator(".ReactCrop img")).toBeVisible();
  await expect(page.locator(".editor canvas")).toHaveJSProperty("width", 516);
  await page.screenshot({ path: testInfo.outputPath("edit.png") });
  await page.getByTitle("Rotate right").click();
  await page.getByTitle("Flip horizontally").click();
  await button(page, "Trim margins").click();
  await page.getByLabel("Transparent background").check();
  await button(page, "Apply changes").click();
  await expect(page.locator(".comparison")).toContainText("146 × 516 px · PNG");
  await expect(page.locator(".panel")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});
test("local presets, keyboard, navigation and links", async ({
  page,
  request,
}) => {
  await page.getByLabel("Width", { exact: true }).fill("302");
  await button(page, "Save preset").click();
  await page.getByLabel("Preset name").fill("School portrait");
  await page.keyboard.press("Enter");
  await page.reload();
  await page.locator("#preset").selectOption("School portrait");
  await expect(page.getByLabel("Width", { exact: true })).toHaveValue("302");
  await button(page, "Tools").click();
  await page.locator("nav").getByText("Signature Resizer").click();
  await expect(page.locator("h1")).toHaveText("Signature Resizer");
  await expect(page.locator("#preset")).toHaveValue("Signature 10–20 KB");
  await page.locator("nav").getByText("FAQ").click();
  await expect(page.locator("#faq")).toBeInViewport();
  await page.locator("#faq summary").first().click();
  await expect(page.locator("#faq p").first()).toBeVisible();
  for (const [slug, title] of [...tools, ...guides, ...info]) {
    const response = await request.get("/" + slug + "/");
    expect(response.ok()).toBeTruthy();
    if (!process.env.TEST_URL)
      expect(await response.text()).toContain(
        "<title>" + title + " | MitchForm</title>",
      );
  }
});
