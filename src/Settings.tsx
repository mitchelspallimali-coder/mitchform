import { useRef, useState } from "react";
import {
  Bookmark,
  ChevronDown,
  Link2,
  Unlink2,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  basic,
  examples,
  formats,
  problem,
  read,
  save,
  type Spec,
} from "./model";
type Props = {
  s: Spec;
  change: (s: Spec) => void;
  reset: () => void;
  filename: string;
  rename: (v: string) => void;
  share?: () => void;
};
export default function Settings({
  s,
  change,
  reset,
  filename,
  rename,
  share,
}: Props) {
  const [saved, setSaved] = useState<Spec[]>(() => read("presets", []));
  const dialog = useRef<HTMLDialogElement>(null);
  const [label, setLabel] = useState(""),
    [error, setError] = useState("");
  const set = (patch: Partial<Spec>) =>
    change({ ...s, ...patch, preset: basic.preset });
  function store(list: Spec[]) {
    if (!save("presets", list)) {
      setError(
        "Local storage is unavailable. Allow site storage to save a preset.",
      );
      return false;
    }
    setSaved(list);
    return true;
  }
  function field(k: "min" | "max" | "w" | "h", title: string, unit: string) {
    return (
      <label>
        {title}
        <span className="inputwrap">
          <input
            type="number"
            aria-label={title}
            step={unit === "KB" ? "any" : 1}
            min={unit === "KB" ? 0 : 1}
            placeholder={unit === "KB" ? "No limit" : "Auto"}
            value={s[k]}
            onChange={(e) => set({ [k]: e.target.value })}
          />
          <span>{unit}</span>
        </span>
      </label>
    );
  }
  const list = [basic, ...examples, ...saved];
  return (
    <section className="settings">
      <div className="row between">
        <h2>
          <SlidersHorizontal />
          Requirements
        </h2>
        <button className="textbtn muted" onClick={reset}>
          <RotateCcw />
          Reset
        </button>
      </div>
      <div className="setting">
        <div className="row between">
          <label htmlFor="preset">Preset</label>
          <button
            className="textbtn"
            onClick={() => {
              setLabel("");
              setError("");
              dialog.current?.showModal();
            }}
          >
            <Bookmark />
            Save preset
          </button>
        </div>
        <div className="select">
          <select
            id="preset"
            value={
              list.some((p) => p.preset === s.preset) ? s.preset : basic.preset
            }
            onChange={(e) =>
              change(list.find((p) => p.preset === e.target.value)!)
            }
          >
            <option>{basic.preset}</option>
            <optgroup label="Generic examples">
              {examples.map((p) => (
                <option key={p.preset}>{p.preset}</option>
              ))}
            </optgroup>
            {saved.length > 0 && (
              <optgroup label="My presets">
                {saved.map((p) => (
                  <option key={p.preset}>{p.preset}</option>
                ))}
              </optgroup>
            )}
          </select>
          <ChevronDown />
        </div>
      </div>
      <div className="pair">
        {field("min", "Min file size", "KB")}
        <span className="dash">–</span>
        {field("max", "Max file size", "KB")}
      </div>
      <div className="pair">
        {field("w", "Width", "px")}
        <button
          className={"linkbtn " + (s.keep ? "on" : "")}
          title="Maintain aspect ratio"
          aria-label="Maintain aspect ratio"
          aria-pressed={s.keep}
          onClick={() => set({ keep: !s.keep })}
        >
          {s.keep ? <Link2 /> : <Unlink2 />}
        </button>
        {field("h", "Height", "px")}
      </div>
      <fieldset>
        <legend>Output format</legend>
        <div className="formats">
          {([...formats, "Original"] as const).map((f) => (
            <button
              key={f}
              aria-pressed={s.format === f}
              onClick={() => set({ format: f })}
            >
              {f}
            </button>
          ))}
        </div>
      </fieldset>
      {problem(s) && (
        <p role="alert" className="bad">
          {problem(s)}
        </p>
      )}
      <details className="advanced">
        <summary>
          Advanced options
          <ChevronDown />
        </summary>
        <div className="stack">
          <label className="row">
            <input
              type="checkbox"
              checked={s.keep}
              onChange={(e) => set({ keep: e.target.checked })}
            />
            Maintain aspect ratio
          </label>
          {s.keep ? (
            <label>
              When both dimensions are set
              <div className="select">
                <select
                  value={s.fit}
                  onChange={(e) => set({ fit: e.target.value as Spec["fit"] })}
                >
                  <option value="pad">Fit with padding</option>
                  <option value="crop">Crop to fit</option>
                </select>
                <ChevronDown />
              </div>
            </label>
          ) : (
            <p>
              With both dimensions set, the image will stretch to fill the
              frame.
            </p>
          )}
          <label className="row between">
            Background for JPG or padding
            <input
              type="color"
              value={s.bg}
              onChange={(e) => set({ bg: e.target.value })}
            />
          </label>
          {!s.w && !s.h && (
            <label className="row">
              <input
                type="checkbox"
                checked={s.shrink}
                onChange={(e) => set({ shrink: e.target.checked })}
              />
              Allow smaller dimensions to meet size limit
            </label>
          )}
          <label>
            Output filename
            <input
              type="text"
              value={filename}
              maxLength={120}
              placeholder="Original name + -ready"
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          <p>
            1 KB = 1,024 bytes. Presets are generic examples. Check the
            requirements on your form.
          </p>
        </div>
      </details>
      {share && (
        <button className="secondary" onClick={share}>
          Apply requirements to all
        </button>
      )}
      <dialog ref={dialog} aria-label="Save preset">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const preset = label.trim();
            if (problem(s)) return setError(problem(s)!);
            if (
              !preset ||
              list.some((p) => p.preset.toLowerCase() === preset.toLowerCase())
            )
              return setError("Choose a unique preset name.");
            const entry = { ...s, preset };
            if (store([...saved, entry])) {
              change(entry);
              dialog.current?.close();
            }
          }}
        >
          <div className="row between">
            <h2>Save preset</h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <label>
            Preset name
            <input
              type="text"
              value={label}
              maxLength={50}
              required
              onChange={(e) => setLabel(e.target.value)}
            />
          </label>
          <p>
            Only the requirements and preset name will be saved in this browser.
          </p>
          {error && (
            <p role="alert" className="bad">
              {error}
            </p>
          )}
          <button className="primary">Save preset</button>
          {saved.map((p) => (
            <div className="row between" key={p.preset}>
              {p.preset}
              <button
                aria-label={"Remove " + p.preset}
                type="button"
                onClick={() => {
                  if (
                    store(saved.filter((x) => x !== p)) &&
                    p.preset === s.preset
                  )
                    set({});
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </form>
      </dialog>
    </section>
  );
}
