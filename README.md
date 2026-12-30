# MitchForm 1.0.0

MitchForm by MitchStudio prepares photos, signatures and scanned images for online applications. It runs as a static React app. All decoding, edits, validation, encoding and ZIP creation happen in the browser.

## Hosting settings

| Setting | Value |
| --- | --- |
| Framework | React 19 with TypeScript, Vite 7 and Tailwind CSS 4 |
| Cloudflare Pages framework preset | None, using the explicit settings below |
| Root directory | Repository root (leave blank). Keep package.json at the top level. |
| Toolchain | Node.js 24.24.0 and pnpm 11.25.0 |
| Dependency installation | `pnpm install --frozen-lockfile` |
| Build command | `pnpm build` |
| Build output directory | `dist` |
| Required environment variables | None |
| Optional build variable | `SITE_URL` for the sitemap, canonical links and Open Graph URLs |

The editable ZIP is a repository root. The production ZIP is a web root. Both should have index.html at their top level. The production ZIP contains prebuilt assets and runs without Node.js, a database or any private keys. Host at the root of a domain or subdomain, since assets use root-relative paths.

## Run locally

Use Node.js 24 and pnpm 11.25.0. From the extracted directory containing package.json, install pnpm if needed and run the development server.

```sh
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm dev
```

Open the local address Vite prints. Use an HTTP server even for local work. Opening index.html directly from the file system will not load the app.

## Prepare a document

Choose Photograph, Signature or Custom Image. Pick a generic example or enter the actual limits from the receiving form. One KB means 1,024 bytes. Leave optional fields empty for no check. The example “below” presets use slightly less than the named ceiling to enforce a strict upper bound. A linked width and height preserve proportions. Enter one side to infer the other. When both are set, use Advanced options to choose padding or a centred crop. Unlink only to allow stretching.

Add images by file selection, drop or paste. Select a file in the list to view all six checks. Edit starts from the original each time. For signatures, review the automatic margin selection and use the handles to restore any faint strokes before applying edits. White cleanup and transparency can affect pale ink. No signature is generated. PNG is selected for transparent signature edits.

Fix Document processes the selected file. A file that already passes can be downloaded directly or re-encoded. A direct download may retain source metadata. Preview before submitting. The status covers the configured file properties only. Each form can impose additional requirements.

Use Add files to start another set. Apply requirements to all copies the selected rules and clears earlier results while retaining manual edits. Fix All processes outstanding documents sequentially. Cancel stops further work after the current native browser operation. ZIP contains only passing files. Clear All Files removes the workspace, leaving previously downloaded files and local preferences alone.

## Production build and checks

```sh
pnpm build
pnpm exec playwright install chromium
pnpm test
pnpm preview
```

The build runs strict TypeScript, Vite and the static page generator. Tests launch their own production preview on port 4173, so stop other listeners there before running them. For an installed Edge browser on Windows, set `$env:TEST_BROWSER='msedge'` in PowerShell before running tests instead of installing Chromium. Set TEST_URL to exercise an existing local development server. The test images are generated at runtime. Playwright reports and screenshots stay in test-results and are excluded from version control.

## Hosting options

Choose one deployment workflow for each Pages project. A private Git repository does not automatically make a deployed website private. This app has no account system. Configure access at the host if a review deployment must remain private.

### GitHub with Cloudflare Pages

Choose this workflow for automatic builds on future pushes. Extract the source ZIP into a new folder. Create an empty GitHub repository, then replace OWNER and REPOSITORY below with its details. Review the staged files before committing. Keep personal images and credentials outside the project.

```sh
git init -b main
git add .
git status
git commit -m "Release MitchForm 1.0.0"
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
```

In Workers & Pages, create a Pages project and connect the GitHub repository. Choose the main production branch and the settings above. Keep the lockfile and .node-version in Git. If your build image selects different tools, you can set `NODE_VERSION=24.24.0` and `PNPM_VERSION=11.25.0` to reproduce the local build.

### Direct Upload

Use the prebuilt MitchForm-Production.zip with the Pages dashboard's Direct Upload option. No build or install command is necessary. A Direct Upload project cannot be converted to Git integration in place. Choose the Git workflow initially if that is your long-term plan. To update a direct upload later, rebuild locally and zip the files and folders inside dist with index.html at the archive root.

### URLs and search metadata

The build creates 16 full HTML entry points, including an index.html for each tool, guide and information page. Serve directory indexes and keep the file structure intact. No catch-all redirect is required. Test direct visits and refreshes at /image-compressor/, /resize-a-signature/ and /privacy/.

Every build includes page titles, descriptions, Open Graph metadata and robots.txt. Without a confirmed public hostname the build intentionally omits sitemap.xml, the Sitemap line in robots.txt, canonical links and og:url to avoid advertising a preview address. All app features work without these tags.

For a public domain, set `SITE_URL` in the production build environment to the full origin including HTTPS, without any path, then rebuild. For a local build, replace the example domain below with the actual public address.

```powershell
$env:SITE_URL = "https://your-domain.example"
pnpm build
```

On a POSIX shell use `SITE_URL=https://your-domain.example pnpm build`. Verify the resulting dist/sitemap.xml contains 16 unique URLs. The domain is used for metadata only. A prebuilt ZIP cannot read environment variables after upload.

See [GitHub remote setup](https://docs.github.com/en/get-started/git-basics/managing-remote-repositories), [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/), [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/), [build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/) and [sitemap guidelines](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

## Code map and dependencies

- src/main.tsx handles navigation and informational views. src/content.js supplies route copy for React and the static generator. scripts/pages.mjs generates route metadata, robots.txt and the sitemap.
- src/Workspace.tsx owns in-memory documents, queued operations, downloads and JSZip archives. src/Settings.tsx owns the preset and requirements controls. src/model.ts contains shared types, validation and preference helpers.
- src/engine.ts checks signatures and declared dimensions before decode, applies oriented browser decoding and uses Canvas for rendering and encoding. src/png.worker.ts uses fflate to recompress filtered PNG data losslessly. src/Editor.tsx combines React Image Crop with Canvas for manual edits and signature adjustments.
- Vite, TypeScript and Tailwind build the app. Inter and Lucide ship locally. Playwright supplies the browser tests and Prettier formats source. Exact resolutions are in pnpm-lock.yaml.
- Add new image tools through the route list and defaults, reusing validation and processing. Keep future document types separate from image-specific encoders. Review AGENTS.md, add synthetic regression tests and update CHANGELOG.md for each release.

## Limits and data handling

No application network API, telemetry, account or document persistence is used. Theme and custom presets are the only saved preferences. Do not put private information in preset names. Normal page and static asset requests are visible to the host. The browser, extensions, operating system and downloaded files have their own privacy settings.

The app accepts still JPG, PNG and WebP. Animation is flattened on re-encode. Browser encoder support varies, especially WebP export. Keep inputs at or below 50 MiB, 24 megapixels and 16,384 pixels per side. Canvas outputs are limited to 16 megapixels and 8,192 pixels per side. Very large metadata headers and unusual or incomplete encodings may be rejected. Large batches and ZIPs still need available memory. Use smaller batches on low-memory devices.

JPEG and WebP use bounded quality searches measured against actual bytes. A valid result is never guaranteed. Lossless PNG uses the native encoder and an additional recompression pass up to four megapixels. Larger PNGs use native encoding alone. No filler is added. Pixel reduction requires explicit dimensions or opt-in. Automatic margin detection assumes a light page and dark marks. Inspect the crop manually.

## License

Original project code and artwork are MIT licensed. Dependencies keep their own licenses. See LICENSE and installed dependency notices.

