import {
  checks,
  mime,
  problem,
  size,
  type Format,
  type Picture,
  type Spec,
} from "./model";
import PngWorker from "./png.worker?worker";
const fail = (message: string): never => {
  throw Error(message);
};
export function canvas(w: number, h: number) {
  if (!w || !h || w * h > 16000000 || Math.max(w, h) > 8192)
    fail(
      "Choose dimensions up to 8192 px per side and 16 megapixels in total.",
    );
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
export function context(c: HTMLCanvasElement) {
  const ctx =
    c.getContext("2d") ||
    fail("Canvas is unavailable. Close other tabs and try again.");
  ctx.imageSmoothingQuality = "high";
  return ctx;
}
export function encode(
  c: HTMLCanvasElement,
  f: Format,
  q?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob(
      (b) =>
        b?.type === mime[f] && b.size
          ? resolve(b)
          : reject(
              Error(
                "This browser could not encode " +
                  f +
                  ". Try another format or smaller dimensions.",
              ),
            ),
      mime[f],
      q,
    ),
  );
}
export async function decode(blob: Blob) {
  try {
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    return fail(
      "This image is damaged or cannot be decoded. Export a fresh JPG, PNG or WebP.",
    );
  }
}
// Check image signatures and declared dimensions before allocating a full bitmap.
async function inspect(file: Blob): Promise<Format> {
  if (file.size > 50 * 1024 * 1024)
    fail("Use a file up to 50 MB to limit memory use.");
  const bytes = new Uint8Array(await file.slice(0, 1024 * 1024).arrayBuffer()),
    v = new DataView(bytes.buffer);
  const str = (a: number, b: number) =>
    String.fromCharCode(...bytes.slice(a, b));
  const safe = (w: number, h: number, f: Format) => {
    if (!w || !h || w * h > 24000000 || Math.max(w, h) > 16384)
      fail("Use an image up to 24 megapixels and 16384 px per side.");
    return f;
  };
  if (
    bytes.length >= 33 &&
    v.getUint32(0) === 0x89504e47 &&
    v.getUint32(4) === 0x0d0a1a0a &&
    str(12, 16) === "IHDR"
  ) {
    const end = new DataView(await file.slice(-12).arrayBuffer());
    if (end.getUint32(4) !== 0x49454e44)
      fail("Incomplete PNG. Select a fresh copy.");
    return safe(v.getUint32(16), v.getUint32(20), "PNG");
  }
  if (
    bytes.length >= 30 &&
    str(0, 4) === "RIFF" &&
    str(8, 12) === "WEBP" &&
    v.getUint32(4, true) + 8 <= file.size
  ) {
    if (str(12, 16) === "VP8X")
      return safe(
        (v.getUint32(24, true) & 0xffffff) + 1,
        (v.getUint32(26, true) >>> 8) + 1,
        "WebP",
      );
    if (str(12, 16) === "VP8 ")
      return safe(
        v.getUint16(26, true) & 16383,
        v.getUint16(28, true) & 16383,
        "WebP",
      );
    if (str(12, 16) === "VP8L")
      return safe(
        (v.getUint32(21, true) & 16383) + 1,
        ((v.getUint32(21, true) >>> 14) & 16383) + 1,
        "WebP",
      );
  }
  if (bytes[0] === 255 && bytes[1] === 216) {
    const tail = new Uint8Array(await file.slice(-65536).arrayBuffer());
    if (!tail.some((b, i) => b === 255 && tail[i + 1] === 217))
      fail("Incomplete JPEG. Select a fresh copy.");
    for (let i = 2; i + 9 < bytes.length && bytes[i] === 255;) {
      if (bytes[i + 1] === 255) {
        i++;
        continue;
      }
      if (
        [
          192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207,
        ].includes(bytes[i + 1])
      )
        return safe(v.getUint16(i + 7), v.getUint16(i + 5), "JPG");
      i += 2 + v.getUint16(i + 2);
    }
  }
  return fail("Invalid or damaged image. Choose a JPG, PNG or WebP file.");
}
export async function picture(file: Blob): Promise<Picture> {
  const format = await inspect(file);
  const blob =
    file.type === mime[format] ? file : file.slice(0, file.size, mime[format]);
  const bitmap = await decode(blob);
  try {
    const { width: w, height: h } = bitmap,
      r = Math.min(1, 320 / Math.max(w, h));
    const c = canvas(
      Math.max(1, Math.round(w * r)),
      Math.max(1, Math.round(h * r)),
    );
    context(c).drawImage(bitmap, 0, 0, c.width, c.height);
    const thumb = c.toDataURL("image/png");
    c.width = 0;
    return { blob, w, h, format, thumb };
  } finally {
    bitmap.close();
  }
}
function optimize(b: Blob, signal: AbortSignal): Promise<Blob> {
  return new Promise((resolve) => {
    const worker = new PngWorker();
    const finish = (value: Blob) => {
      worker.terminate();
      signal.removeEventListener("abort", cancel);
      clearTimeout(timer);
      resolve(value);
    };
    const cancel = () => finish(b),
      timer = setTimeout(cancel, 12000);
    signal.addEventListener("abort", cancel, { once: true });
    worker.onmessage = (e) => finish(e.data);
    worker.onerror = cancel;
    worker.postMessage(b);
  });
}
async function compress(
  c: HTMLCanvasElement,
  f: Format,
  max: number,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  let best = await encode(c, f, 1);
  if (f === "PNG") {
    if (c.width * c.height <= 4000000 && !signal.aborted)
      best = await optimize(best, signal);
    return best;
  }
  if (best.size <= max) return best;
  let lo = 0,
    hi = 100;
  const smallest = await encode(c, f, 0);
  best = smallest.size < best.size ? smallest : best;
  while (hi - lo > 1) {
    signal.throwIfAborted();
    const mid = Math.floor((lo + hi) / 2),
      b = await encode(c, f, mid / 100);
    if (b.size <= max) {
      best = b;
      lo = mid;
    } else {
      hi = mid;
      if (best.size > max && b.size < best.size) best = b;
    }
  }
  return best;
}
export async function fix(p: Picture, s: Spec, signal: AbortSignal) {
  const issue = problem(s);
  if (issue) fail(issue);
  const f = s.format === "Original" ? p.format : s.format;
  const max = s.max ? Math.floor(+s.max * 1024) : Infinity,
    min = Math.ceil(+s.min * 1024);
  const source = await decode(p.blob);
  let w = +s.w || (s.h ? Math.max(1, Math.round((p.w * +s.h) / p.h)) : p.w);
  let h = +s.h || (s.w ? Math.max(1, Math.round((p.h * +s.w) / p.w)) : p.h);
  const auto = s.shrink && !s.w && !s.h;
  if (auto) {
    const limit = Math.min(
      1,
      8192 / w,
      8192 / h,
      Math.sqrt(16000000 / (w * h)),
    );
    w = Math.max(1, Math.floor(w * limit));
    h = Math.max(1, Math.floor(h * limit));
  }
  try {
    for (let pass = 0; pass < 12; pass++) {
      signal.throwIfAborted();
      const c = canvas(w, h),
        ctx = context(c);
      const scale = (s.fit === "crop" ? Math.max : Math.min)(w / p.w, h / p.h);
      const dw = s.keep ? p.w * scale : w,
        dh = s.keep ? p.h * scale : h;
      if (f === "JPG") {
        ctx.fillStyle = s.bg;
        ctx.fillRect(0, 0, w, h);
      } else if (
        s.keep &&
        s.fit === "pad" &&
        (dw < w - 0.01 || dh < h - 0.01)
      ) {
        ctx.fillStyle = s.bg;
        ctx.fillRect(0, 0, w, h);
        ctx.clearRect((w - dw) / 2, (h - dh) / 2, dw, dh);
      }
      ctx.drawImage(source, (w - dw) / 2, (h - dh) / 2, dw, dh);
      const blob = await compress(c, f, max, signal);
      c.width = 0;
      signal.throwIfAborted();
      if (blob.size < min)
        fail(
          "The largest fitting encode was " +
            size(blob.size) +
            ". Lower the minimum, raise the maximum or increase the dimensions. MitchForm never pads files with extra bytes.",
        );
      if (blob.size <= max) {
        const out = await picture(blob);
        if (
          out.format !== f ||
          out.w !== w ||
          out.h !== h ||
          !checks(out, s).every((c) => c.ok)
        )
          fail(
            "The encoded image failed validation. Try different requirements.",
          );
        return out;
      }
      if (!auto || (w === 1 && h === 1) || pass === 11)
        fail(
          (f === "PNG"
            ? "Lossless PNG has no quality slider. Try WebP or JPG. "
            : "") +
            "The smallest tested file was " +
            size(blob.size) +
            ". Increase the limit or allow smaller dimensions.",
        );
      const factor = Math.min(0.85, 0.94 * Math.sqrt(max / blob.size));
      w = Math.max(1, Math.floor(w * factor));
      h = Math.max(1, Math.round((w * p.h) / p.w));
    }
    return fail("No compatible output found.");
  } finally {
    source.close();
  }
}
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
