import { useEffect, useRef, useState } from "react";
import ReactCrop, {
  makeAspectCrop,
  centerCrop,
  type PercentCrop,
} from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import {
  X,
  RotateCcw,
  RotateCw,
  FlipHorizontal,
  Hand,
  ScanLine,
} from "lucide-react";
import { canvas, context, decode, encode, picture } from "./engine";
import type { Item, Picture } from "./model";
const full: PercentCrop = { unit: "%", x: 0, y: 0, width: 100, height: 100 };
const initial = {
  turn: 0,
  flip: false,
  brightness: 0,
  contrast: 0,
  white: 0,
  transparent: false,
};
function render(
  bitmap: ImageBitmap,
  opt: typeof initial,
  maxSide: number,
  crop = full,
) {
  const { turn, flip, brightness, contrast, white, transparent } = opt;
  const w = turn % 2 ? bitmap.height : bitmap.width,
    h = turn % 2 ? bitmap.width : bitmap.height;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const out = canvas(
    Math.max(1, Math.round((w * scale * crop.width) / 100)),
    Math.max(1, Math.round((h * scale * crop.height) / 100)),
  );
  const ctx = context(out);
  ctx.translate(
    w * scale * (0.5 - crop.x / 100),
    h * scale * (0.5 - crop.y / 100),
  );
  ctx.scale(flip ? -scale : scale, scale);
  ctx.rotate((turn * Math.PI) / 2);
  ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  if (brightness || contrast || white || transparent) {
    const img = ctx.getImageData(0, 0, out.width, out.height),
      data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      for (let j = i; j < i + 3; j++)
        data[j] = (data[j] - 128) * (1 + contrast / 100) + 128 + brightness;
      const light = Math.min(data[i], data[i + 1], data[i + 2]);
      if (white && light >= 255 - white)
        data[i] = data[i + 1] = data[i + 2] = 255;
      if (transparent) {
        const alpha = 1 - Math.min(data[i], data[i + 1], data[i + 2]) / 255;
        data[i + 3] *= alpha;
        if (alpha)
          for (let j = i; j < i + 3; j++)
            data[j] = 255 - (255 - data[j]) / alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  return out;
}
// Find ink relative to light paper, with a safety margin on every edge.
function margins(c: HTMLCanvasElement): PercentCrop {
  const { width: w, height: h } = c,
    d = context(c).getImageData(0, 0, w, h).data;
  let l = w,
    r = 0,
    t = h,
    b = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (
      d[i + 3] < 50 ||
      0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] > 185
    )
      continue;
    const x = (i / 4) % w,
      y = Math.floor(i / 4 / w);
    l = Math.min(l, x);
    t = Math.min(t, y);
    r = Math.max(r, x);
    b = Math.max(b, y);
  }
  if (l > r) return full;
  l = Math.max(0, l - 8);
  t = Math.max(0, t - 8);
  return {
    unit: "%",
    x: (l / w) * 100,
    y: (t / h) * 100,
    width: ((Math.min(w, r + 9) - l) / w) * 100,
    height: ((Math.min(h, b + 9) - t) / h) * 100,
  };
}
export default function Editor({
  doc,
  close,
  apply,
}: {
  doc: Item;
  close: () => void;
  apply: (p: Picture, transparent: boolean) => void;
}) {
  const modal = useRef<HTMLDialogElement>(null),
    preview = useRef<HTMLCanvasElement>(null);
  const bitmap = useRef<ImageBitmap | null>(null),
    surface = useRef<HTMLCanvasElement | null>(null);
  const sig = doc.type === "Signature";
  const [opt, update] = useState(initial),
    [crop, setCrop] = useState(full),
    [url, setUrl] = useState(""),
    [ratio, setRatio] = useState("Free"),
    [cw, width] = useState("3"),
    [ch, height] = useState("2");
  const [zoom, setZoom] = useState(1),
    [pan, setPan] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [loaded, load] = useState(false);
  const aspect =
    ratio === "Free"
      ? undefined
      : ratio === "Custom"
        ? +cw / +ch
        : ratio === "Target"
          ? +doc.spec.w / +doc.spec.h
          : ratio === "Square"
            ? 1
            : ratio === "Portrait"
              ? 3 / 4
              : 4 / 3;
  const valid = aspect && isFinite(aspect) && aspect > 0 ? aspect : undefined;
  useEffect(() => {
    modal.current?.showModal();
    let stopped = false;
    decode(doc.original.blob)
      .then((img) => {
        if (stopped) return img.close();
        bitmap.current = img;
        load(true);
      })
      .catch((e) => setError(e.message));
    return () => {
      stopped = true;
      bitmap.current?.close();
    };
  }, [doc]);
  useEffect(() => {
    if (!loaded || !bitmap.current) return;
    const first = !surface.current,
      c = render(bitmap.current, opt, 1100);
    surface.current = c;
    setUrl(c.toDataURL());
    if (first && sig) setCrop(margins(c));
  }, [loaded, opt, sig]);
  useEffect(() => {
    const c = surface.current;
    if (!c) return;
    if (valid)
      setCrop(
        centerCrop(
          makeAspectCrop({ unit: "%", width: 98 }, valid, c.width, c.height),
          c.width,
          c.height,
        ),
      );
  }, [valid, opt.turn, loaded]);
  useEffect(() => {
    const c = surface.current,
      p = preview.current;
    if (!p || !c || !crop.width || !crop.height) return;
    const w = (c.width * crop.width) / 100,
      h = (c.height * crop.height) / 100;
    p.width = Math.max(1, Math.round(w));
    p.height = Math.max(1, Math.round(h));
    context(p).drawImage(
      c,
      (c.width * crop.x) / 100,
      (c.height * crop.y) / 100,
      w,
      h,
      0,
      0,
      p.width,
      p.height,
    );
  }, [crop, url]);
  const rotate = (n: number) => {
    setCrop(full);
    update({ ...opt, turn: (opt.turn + n + 4) % 4 });
  };
  function range(k: "brightness" | "contrast" | "white", title: string) {
    return (
      <label>
        {title} · {opt[k]}
        <input
          type="range"
          min={k === "white" ? 0 : -80}
          max={k === "white" ? 100 : 100}
          value={opt[k]}
          onChange={(e) => update({ ...opt, [k]: +e.target.value })}
        />
      </label>
    );
  }
  async function commit() {
    if (!bitmap.current) return;
    setBusy(true);
    try {
      if (!crop.width || !crop.height || (ratio === "Custom" && !valid))
        throw Error("Choose a valid crop and ratio.");
      const c = render(bitmap.current, opt, Infinity, crop);
      const p = await picture(await encode(c, "PNG"));
      c.width = 0;
      apply(p, opt.transparent);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <dialog
      className="editor"
      ref={modal}
      onCancel={close}
      aria-label="Image editor"
    >
      <div className="row between">
        <h2>Edit {doc.type.toLowerCase()}</h2>
        <button aria-label="Close editor" onClick={close}>
          <X />
        </button>
      </div>
      <p>
        Edits start from the original. Drag the selection or use the arrow keys
        to reposition it.
      </p>
      <div className="editgrid">
        <div className="stack">
          <div
            className={"stage " + (pan ? "pan" : "")}
            onPointerDown={(e) => {
              if (pan) e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (pan && e.currentTarget.hasPointerCapture(e.pointerId))
                e.currentTarget.scrollBy(-e.movementX, -e.movementY);
            }}
          >
            {url && (
              <div
                style={{
                  width: zoom * 100 + "%",
                  minHeight: "100%",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <ReactCrop
                  crop={crop}
                  onChange={(_, pc) => setCrop(pc)}
                  aspect={valid}
                  keepSelection
                  disabled={pan}
                  ruleOfThirds
                >
                  <img
                    src={url}
                    style={{
                      maxHeight: zoom * 340 + "px",
                      width:
                        (zoom * 340 * surface.current!.width) /
                          surface.current!.height +
                        "px",
                      objectFit: "contain",
                      maxWidth: "100%",
                      height: "auto",
                      aspectRatio:
                        surface.current!.width + "/" + surface.current!.height,
                    }}
                    alt="Crop selection"
                  />
                </ReactCrop>
              </div>
            )}
          </div>
          <div className="row controls">
            <button title="Rotate left" onClick={() => rotate(-1)}>
              <RotateCcw />
            </button>
            <button title="Rotate right" onClick={() => rotate(1)}>
              <RotateCw />
            </button>
            <button
              title="Flip horizontally"
              onClick={() => update({ ...opt, flip: !opt.flip })}
            >
              <FlipHorizontal />
            </button>
            <button aria-pressed={pan} onClick={() => setPan(!pan)}>
              <Hand />
              Pan
            </button>
            {sig && (
              <button
                onClick={() => {
                  setRatio("Free");
                  if (surface.current) setCrop(margins(surface.current));
                }}
              >
                <ScanLine />
                Trim margins
              </button>
            )}
          </div>
          <label>
            Zoom · {Math.round(zoom * 100)}%
            <input
              type="range"
              min="1"
              max="4"
              step=".1"
              value={zoom}
              onChange={(e) => setZoom(+e.target.value)}
            />
          </label>
          <label>
            Crop ratio
            <select value={ratio} onChange={(e) => setRatio(e.target.value)}>
              <option>Free</option>
              <option value="Square">1:1 square</option>
              <option value="Portrait">3:4 portrait</option>
              <option value="Landscape">4:3 landscape</option>
              {+doc.spec.w > 0 && +doc.spec.h > 0 && (
                <option value="Target">Target dimensions</option>
              )}
              <option>Custom</option>
            </select>
          </label>
          {ratio === "Custom" && (
            <div className="row">
              <input
                aria-label="Ratio width"
                type="number"
                min="1"
                value={cw}
                onChange={(e) => width(e.target.value)}
              />
              <input
                aria-label="Ratio height"
                type="number"
                min="1"
                value={ch}
                onChange={(e) => height(e.target.value)}
              />
            </div>
          )}
        </div>
        <div className="stack">
          <h3>Crop preview</h3>
          <div className="checker">
            <canvas ref={preview} />
          </div>
          {sig && (
            <>
              {range("brightness", "Brightness")}
              {range("contrast", "Contrast")}
              {range("white", "White cleanup")}
              <label className="row">
                <input
                  type="checkbox"
                  checked={opt.transparent}
                  onChange={(e) =>
                    update({ ...opt, transparent: e.target.checked })
                  }
                />
                Transparent background
              </label>
              {opt.transparent && (
                <p>Applies PNG output to keep transparency.</p>
              )}
            </>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
      <div className="row between mt-5">
        <button
          className="secondary"
          onClick={() => {
            update(initial);
            setRatio("Free");
            setCrop(full);
            setZoom(1);
            setPan(false);
            setError("");
          }}
        >
          Reset changes
        </button>
        <button disabled={!loaded || busy} className="primary" onClick={commit}>
          Apply changes
        </button>
      </div>
    </dialog>
  );
}
