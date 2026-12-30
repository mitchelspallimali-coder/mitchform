export const categories = ["Photograph", "Signature", "Custom Image"] as const;
export type Category = (typeof categories)[number];
export const formats = ["JPG", "PNG", "WebP"] as const;
export type Format = (typeof formats)[number];
export const mime = { JPG: "image/jpeg", PNG: "image/png", WebP: "image/webp" };
export type Spec = {
  min: string;
  max: string;
  w: string;
  h: string;
  format: Format | "Original";
  keep: boolean;
  fit: "pad" | "crop";
  bg: string;
  shrink: boolean;
  preset: string;
};
export const basic: Spec = {
  min: "",
  max: "",
  w: "",
  h: "",
  format: "Original",
  keep: true,
  fit: "pad",
  bg: "#ffffff",
  shrink: false,
  preset: "Custom requirements",
};
export function preset(
  preset: string,
  min = "",
  max = "",
  format: Spec["format"] = "JPG",
): Spec {
  return { ...basic, min, max, format, preset };
}
export const examples = [
  preset("Photograph 20–50 KB", "20", "50"),
  preset("Photograph 50–100 KB", "50", "100"),
  preset("Signature 10–20 KB", "10", "20"),
  preset("Signature 20–50 KB", "20", "50"),
  ...["100", "200", "500"].map((n) =>
    preset("Image below " + n + " KB", "", String(+n - 0.001), "Original"),
  ),
];
export type Picture = {
  blob: Blob;
  w: number;
  h: number;
  format: Format;
  thumb: string;
};
export type Item = {
  id: number;
  name: string;
  type: Category;
  spec: Spec;
  filename: string;
  original: Picture;
  edit?: Picture;
  result?: Picture;
  error?: string;
};
export const size = (n: number) =>
  n >= 1048576
    ? (n / 1048576).toFixed(2) + " MB"
    : (n / 1024).toFixed(2) + " KB";
export const fmt = (p: Picture) => p.w + " × " + p.h + " px · " + p.format;
export function problem(s: Spec) {
  if (
    [s.w, s.h].some((v) => v && (!Number.isInteger(+v) || +v < 1 || +v > 8192))
  )
    return "Use whole pixel values between 1 and 8192.";
  if (+s.w * +s.h > 16000000)
    return "Choose output dimensions up to 16 megapixels.";
  if (
    [s.min, s.max].some((v) => v && (!Number.isFinite(+v) || +v < 0)) ||
    (s.max && +s.max === 0)
  )
    return "Enter a positive maximum and a non-negative minimum.";
  if (s.max && Math.ceil(+s.min * 1024) > Math.floor(+s.max * 1024))
    return "The maximum must allow at least the minimum size.";
  if (!s.keep && !!s.w !== !!s.h)
    return "Set both dimensions or maintain the aspect ratio.";
}
export function checks(p: Picture, s: Spec) {
  const n = p.blob.size,
    low = n >= +s.min * 1024,
    high = !s.max || n <= +s.max * 1024;
  return [
    {
      label: "File size",
      ok: low && high,
      value: n.toLocaleString() + " bytes",
    },
    {
      label: "Minimum",
      ok: low,
      value: s.min ? s.min + " KB" + (low ? "" : " · increase size") : "None",
    },
    {
      label: "Maximum",
      ok: high,
      value: s.max ? s.max + " KB" + (high ? "" : " · compress") : "None",
    },
    ...(["w", "h"] as const).map((k) => ({
      label: k === "w" ? "Width" : "Height",
      ok: !s[k] || +s[k] === p[k],
      value:
        p[k] +
        " px" +
        (s[k] && +s[k] !== p[k] ? " · need " + s[k] + " px" : ""),
    })),
    {
      label: "Format",
      ok: s.format === "Original" || p.format === s.format,
      value:
        p.format +
        (s.format === "Original" || p.format === s.format
          ? ""
          : " · need " + s.format),
    },
  ];
}
export const target = (d: Item): Spec => ({
  ...d.spec,
  format: d.spec.format === "Original" ? d.original.format : d.spec.format,
});
export const current = (d: Item) => d.result || d.edit || d.original;
export const ready = (d: Item) =>
  !d.error &&
  !problem(d.spec) &&
  checks(current(d), target(d)).every((c) => c.ok);
export function filename(d: Item) {
  const stem = (d.filename.trim() || d.name.replace(/\.[^.]*$/, "") + "-ready")
    .replace(/\.(jpe?g|png|webp)$/i, "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .slice(0, 120)
    .replace(/[. ]+$/, "");
  const ext = "." + current(d).format.toLowerCase();
  return (
    (stem || "image") +
    ((stem + ext).toLowerCase() === d.name.toLowerCase() ? "-ready" : "") +
    ext
  );
}
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
