import { readFile, writeFile, mkdir } from "node:fs/promises";
import { readdir } from "node:fs/promises";
import { tools, guides, info } from "../src/content.js";
const manifest = JSON.parse(await readFile("package.json", "utf8"));
let notices = await readFile("LICENSE", "utf8");
for (const dep of Object.keys(manifest.dependencies)) {
  const dir = "node_modules/" + dep + "/";
  const file = (await readdir(dir)).find((f) => /^license(\.|$)/i.test(f));
  if (file)
    notices += "\n\n" + dep + "\n\n" + (await readFile(dir + file, "utf8"));
}
await writeFile("dist/licenses.txt", notices);
// Only a stable, explicitly chosen public origin belongs in search results.
// A preview build may be served on a different hostname for every commit.
function publicOrigin(value) {
  if (!value?.trim()) return null;
  const url = new URL(value.trim());
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      "SITE_URL must be an HTTP(S) origin without a path, credentials, query or fragment.",
    );
  }
  return url.origin;
}
const origin = publicOrigin(process.env.SITE_URL);
const base = await readFile("dist/index.html", "utf8");
const urls = [];
function withOrigin(html, path) {
  if (!origin) return html;
  const url = origin + path;
  urls.push(url);
  return html.replace(
    "</head>",
    () =>
      '<link rel="canonical" href="' +
      url +
      '">' +
      '<meta property="og:url" content="' +
      url +
      '"></head>',
  );
}
await writeFile("dist/index.html", withOrigin(base, "/"));
for (const [slug, title, desc] of [
  ...tools,
  ...info,
  ...guides.map(([slug, title, , description]) => [slug, title, description]),
]) {
  await mkdir("dist/" + slug, { recursive: true });
  const html = base
    .replace(/<title>.*?<\/title>/, "<title>" + title + " | MitchForm</title>")
    .replace(
      /(<meta (?:name="description"|property="og:description") content=")[^"]*"/g,
      "$1" + desc.replaceAll('"', "&quot;") + '"',
    )
    .replace("MitchForm by MitchStudio", title + " | MitchForm");
  await writeFile(
    "dist/" + slug + "/index.html",
    withOrigin(html, "/" + slug + "/"),
  );
}
await writeFile(
  "dist/robots.txt",
  "User-agent: *\nAllow: /\n" +
    (origin ? "Sitemap: " + origin + "/sitemap.xml\n" : ""),
);
if (origin) {
  await writeFile(
    "dist/sitemap.xml",
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.map((url) => "<url><loc>" + url + "</loc></url>").join("") +
      "</urlset>",
  );
}
