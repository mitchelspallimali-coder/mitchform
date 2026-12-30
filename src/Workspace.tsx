import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Image as ImageIcon,
  Signature,
  Upload,
  CloudUpload,
  LockKeyhole,
  Download,
  Plus,
  Trash2,
  WandSparkles,
  CircleCheck,
  CircleAlert,
  TriangleAlert,
  Crop,
  X,
  FileArchive,
  ScanSearch,
} from "lucide-react";
import JSZip from "jszip";
import {
  basic,
  categories,
  checks,
  current,
  examples,
  filename,
  fmt,
  preset,
  problem,
  ready,
  size,
  target,
  type Category,
  type Item,
  type Spec,
} from "./model";
import { download, fix, picture } from "./engine";
import Settings from "./Settings";
import Editor from "./Editor";
const icons = [Camera, Signature, ImageIcon];
function defaults(cat: Category, route: string) {
  if (route === "document-checker" || route === "image-resizer") return basic;
  if (route === "image-format-converter")
    return preset(basic.preset, "", "", "JPG");
  if (route === "target-kb-compressor")
    return preset(basic.preset, "", "50", "JPG");
  return examples[cat === "Photograph" ? 0 : cat === "Signature" ? 2 : 4];
}
function status(d: Item) {
  const msg = problem(d.spec) || d.error;
  return (
    <span className={"status " + (msg ? "bad" : ready(d) ? "ok" : "warn")}>
      {msg ? (
        <>
          <TriangleAlert />
          Cannot process
        </>
      ) : ready(d) ? (
        <>
          <CircleCheck />
          Ready to upload
        </>
      ) : (
        <>
          <CircleAlert />
          Needs adjustment
        </>
      )}
    </span>
  );
}
function Preview({ doc, close }: { doc: Item; close: () => void }) {
  const modal = useRef<HTMLDialogElement>(null),
    [src, setSrc] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(current(doc).blob);
    setSrc(url);
    modal.current?.showModal();
    return () => URL.revokeObjectURL(url);
  }, [doc]);
  return (
    <dialog
      ref={modal}
      onCancel={close}
      className="preview"
      aria-label="Output preview"
    >
      <div className="row between">
        <h2>Image preview</h2>
        <button aria-label="Close preview" onClick={close}>
          <X />
        </button>
      </div>
      <div className="checker">
        {src && <img src={src} alt="Current document" />}
      </div>
      <p>
        {fmt(current(doc))} · {size(current(doc).blob.size)}
      </p>
    </dialog>
  );
}
export default function Workspace({ route }: { route: string }) {
  const [docs, setDocs] = useState<Item[]>([]),
    [id, select] = useState(0),
    [cat, category] = useState<Category>("Photograph");
  const [draft, setDraft] = useState<Spec>(examples[0]),
    [name, rename] = useState("");
  const [modal, show] = useState(""),
    [errors, setErrors] = useState<string[]>([]),
    [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState(""),
    [notice, setNotice] = useState("");
  const control = useRef<AbortController | null>(null),
    seq = useRef(0),
    input = useRef<HTMLInputElement>(null),
    clear = useRef<HTMLDialogElement>(null);
  const active = docs.find((d) => d.id === id),
    s = active?.spec || draft,
    type = active?.type || cat;
  const passed = docs.filter(ready);
  const patch = (id: number, value: Partial<Item>) =>
    setDocs((ds) => ds.map((d) => (d.id === id ? { ...d, ...value } : d)));
  function change(spec: Spec) {
    if (active) patch(active.id, { spec, error: undefined, result: undefined });
    else setDraft(spec);
  }
  function reset(categoryName: Category) {
    const spec = defaults(categoryName, route);
    if (active)
      patch(active.id, {
        type: categoryName,
        spec,
        filename: "",
        result: undefined,
        error: undefined,
      });
    else {
      category(categoryName);
      setDraft(spec);
      rename("");
    }
  }
  useEffect(() => {
    const t =
      route === "signature-resizer"
        ? "Signature"
        : route
          ? "Custom Image"
          : "Photograph";
    category(t);
    setDraft(defaults(t, route));
    select(0);
    rename("");
    setNotice("");
  }, [route]);
  async function run(job: (signal: AbortSignal) => Promise<void>) {
    if (control.current) return;
    const c = new AbortController();
    control.current = c;
    setNotice("");
    setErrors([]);
    try {
      await job(c.signal);
    } catch (e) {
      if (!c.signal.aborted) setErrors([(e as Error).message]);
    } finally {
      if (c.signal.aborted)
        setNotice("Stopped. Completed files are still available.");
      control.current = null;
      setProgress("");
    }
  }
  function add(files: File[]) {
    if (!files.length) return;
    run(async (signal) => {
      let first = true;
      for (const [i, file] of files.entries()) {
        if (signal.aborted) break;
        setProgress("Checking image " + (i + 1) + " of " + files.length);
        try {
          const original = await picture(file);
          if (signal.aborted) break;
          const doc: Item = {
            id: ++seq.current,
            name: file.name,
            type,
            spec: s,
            filename: active ? "" : name,
            original,
          };
          setDocs((ds) => [...ds, doc]);
          if (first) {
            select(doc.id);
            first = false;
          }
        } catch (e) {
          setErrors((es) => [...es, file.name + " — " + (e as Error).message]);
        }
      }
    });
  }
  useEffect(() => {
    function paste(e: ClipboardEvent) {
      if (
        document.querySelector("article") ||
        modal ||
        clear.current?.open ||
        !e.clipboardData?.files.length
      )
        return;
      e.preventDefault();
      add(Array.from(e.clipboardData.files));
    }
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  });
  function process(items: Item[]) {
    run(async (signal) => {
      let failed = 0;
      for (const [i, d] of items.entries()) {
        if (signal.aborted) return;
        setProgress("Processing " + (i + 1) + " of " + items.length);
        try {
          const result = await fix(d.edit || d.original, target(d), signal);
          if (!signal.aborted) patch(d.id, { result, error: undefined });
        } catch (e) {
          if (signal.aborted) return;
          failed++;
          patch(d.id, { error: (e as Error).message, result: undefined });
        }
      }
      if (items.length > 1)
        setNotice(
          items.length -
            failed +
            " processed. " +
            (failed ? failed + " need review." : ""),
        );
    });
  }
  function zip() {
    run(async (signal) => {
      const zip = new JSZip(),
        used = new Set<string>();
      for (const [i, d] of passed.entries()) {
        if (signal.aborted) return;
        setProgress("Packing " + (i + 1) + " of " + passed.length);
        let file = filename(d),
          n = 2;
        while (used.has(file.toLowerCase()))
          file = filename(d).replace(/(\.[^.]+)$/, "-" + n++ + "$1");
        used.add(file.toLowerCase());
        zip.file(file, await current(d).blob.arrayBuffer());
      }
      const out = await zip.generateAsync({ type: "blob" }, (m) => {
        if (!signal.aborted)
          setProgress("Creating ZIP · " + Math.round(m.percent) + "%");
      });
      if (!signal.aborted) download(out, "MitchForm-ready.zip");
    });
  }
  function remove(d: Item) {
    const rest = docs.filter((x) => x.id !== d.id);
    setDocs(rest);
    setNotice("");
    if (active === d) select(rest[0]?.id || 0);
  }
  const pick = () => input.current?.click();
  const p = active && current(active),
    original = active?.original;
  const delta =
    p && original ? (1 - p.blob.size / original.blob.size) * 100 : 0;
  return (
    <div className="workarea">
      <input
        hidden
        ref={input}
        type="file"
        aria-label="Select images"
        multiple
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        onChange={(e) => {
          add(Array.from(e.target.files || []));
          e.target.value = "";
        }}
      />
      {progress && (
        <div role="status" className="notice row between">
          <span>{progress}</span>
          <button onClick={() => control.current?.abort()}>Cancel</button>
        </div>
      )}
      {notice && (
        <div role="status" className="notice row between">
          {notice}
          <button aria-label="Dismiss" onClick={() => setNotice("")}>
            <X />
          </button>
        </div>
      )}
      {errors.length > 0 && (
        <div role="alert" className="notice bad row between">
          <div>
            {errors.map((x, i) => (
              <p key={i}>{x}</p>
            ))}
          </div>
          <button aria-label="Dismiss error" onClick={() => setErrors([])}>
            <X />
          </button>
        </div>
      )}
      <div
        inert={!!progress}
        className="panel"
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={(e) => {
          if (
            !(e.relatedTarget instanceof Node) ||
            !e.currentTarget.contains(e.relatedTarget)
          )
            setDrag(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add(Array.from(e.dataTransfer.files));
        }}
      >
        <section className="files">
          <div className="row between">
            <h2>
              <CloudUpload />
              {active ? "Your documents" : "Upload documents"}
            </h2>
            {!!docs.length && (
              <button
                className="textbtn"
                onClick={() =>
                  active
                    ? (category(type), setDraft(s), rename(""), select(0))
                    : select(docs[0].id)
                }
              >
                {active ? (
                  <>
                    <Plus />
                    Add files
                  </>
                ) : (
                  "Back to files"
                )}
              </button>
            )}
          </div>
          <div className="tabs" role="group" aria-label="Document type">
            {categories.map((c, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={c}
                  aria-pressed={type === c}
                  onClick={() => {
                    if (type !== c) reset(c);
                  }}
                >
                  <Icon />
                  {c}
                </button>
              );
            })}
          </div>
          {!active ? (
            <div className={"drop " + (drag ? "drag" : "")} onClick={pick}>
              <img src="/upload.svg" alt="" draggable={false} />
              <h3>
                {drag
                  ? "Drop your images here"
                  : "Drag & drop your images here"}
              </h3>
              <p>
                or paste from clipboard{" "}
                <kbd>{/Mac/.test(navigator.platform) ? "⌘" : "Ctrl"}</kbd>
                <kbd>V</kbd>
              </p>
              <button
                className="primary"
                onClick={(e) => {
                  e.stopPropagation();
                  pick();
                }}
              >
                <Upload />
                Choose files
              </button>
              <small>JPG, JPEG, PNG or WebP</small>
            </div>
          ) : (
            p &&
            original && (
              <>
                <div className={"filelist " + (drag ? "drag" : "")}>
                  {docs.map((d) => (
                    <div
                      className={"file " + (d === active ? "chosen" : "")}
                      key={d.id}
                    >
                      <button
                        className="row filepick"
                        aria-pressed={d === active}
                        onClick={() => select(d.id)}
                      >
                        <img alt="" src={d.original.thumb} />
                        <span>
                          <strong>{d.name}</strong>
                          <small>
                            {size(d.original.blob.size)} · {fmt(d.original)}
                          </small>
                          {status(d)}
                        </span>
                      </button>
                      <button
                        aria-label={"Remove " + d.name}
                        onClick={() => remove(d)}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="row between flex-wrap">
                  <h3>{type}</h3>
                  <div className="row">
                    <button className="textbtn" onClick={() => show("preview")}>
                      <ScanSearch />
                      Preview
                    </button>
                    <button className="textbtn" onClick={() => show("edit")}>
                      <Crop />
                      Edit
                    </button>
                  </div>
                </div>
                {type === "Signature" && !active.edit && (
                  <p className="hint">
                    Open Edit to trim light margins automatically, adjust the
                    ink and clean up the background.
                  </p>
                )}
                {(active.result || active.edit) && (
                  <div className="comparison">
                    <img src={p.thumb} alt="Current output" />
                    <div>
                      <b>
                        {active.result ? "Result" : "Edited"} ·{" "}
                        {Math.abs(delta).toFixed(1)}%{" "}
                        {delta >= 0 ? "saved" : "larger"}
                      </b>
                      <p>
                        Before · {size(original.blob.size)} · {fmt(original)}
                      </p>
                      <p>
                        After · {size(p.blob.size)} · {fmt(p)}
                      </p>
                      <button
                        className="textbtn"
                        onClick={() =>
                          patch(id, {
                            edit: undefined,
                            result: undefined,
                            error: undefined,
                          })
                        }
                      >
                        Restore original
                      </button>
                    </div>
                  </div>
                )}
                <div className="checks">
                  {checks(p, target(active)).map((c) => (
                    <div key={c.label} className="row">
                      {c.ok ? (
                        <CircleCheck className="ok" />
                      ) : (
                        <CircleAlert className="warn" />
                      )}
                      <span>
                        {c.label}
                        <strong>{c.value}</strong>
                      </span>
                    </div>
                  ))}
                </div>
                {(active.error || problem(s)) && (
                  <p className="bad" role="alert">
                    {problem(s) || active.error}
                  </p>
                )}
                <div className="row actions">
                  {ready(active) ? (
                    <button
                      className="primary"
                      onClick={() => download(p.blob, filename(active))}
                    >
                      <Download />
                      Download
                    </button>
                  ) : (
                    <button
                      className="primary"
                      disabled={!!problem(s)}
                      onClick={() => process([active])}
                    >
                      <WandSparkles />
                      Fix Document
                    </button>
                  )}
                  {ready(active) && !active.result && (
                    <button
                      className="secondary"
                      onClick={() => process([active])}
                    >
                      Re-encode
                    </button>
                  )}
                </div>
              </>
            )
          )}
          <p className="privacyline">
            <LockKeyhole />
            Your files never leave your device
          </p>
        </section>
        <Settings
          s={s}
          change={change}
          reset={() => reset(type)}
          filename={active?.filename ?? name}
          rename={(v) => (active ? patch(id, { filename: v }) : rename(v))}
          share={
            docs.length > 1
              ? () => {
                  setDocs((ds) =>
                    ds.map((d) => ({
                      ...d,
                      spec: s,
                      result: undefined,
                      error: undefined,
                    })),
                  );
                  setNotice("Requirements applied to all documents.");
                }
              : undefined
          }
        />
        {!!docs.length && (
          <div className="batch row between">
            <button
              className="textbtn muted"
              onClick={() => clear.current?.showModal()}
            >
              <Trash2 />
              Clear All Files
            </button>
            {docs.length > 1 && (
              <div className="row flex-wrap">
                <span>
                  {passed.length} of {docs.length} ready
                </span>
                {passed.length < docs.length && (
                  <button
                    className="secondary"
                    onClick={() => process(docs.filter((d) => !ready(d)))}
                  >
                    Fix All
                  </button>
                )}
                {passed.length > 0 && (
                  <button className="primary" onClick={zip}>
                    <FileArchive />
                    Download ZIP
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      <dialog ref={clear} aria-label="Clear files">
        <div className="stack">
          <h2>Clear all files?</h2>
          <p>
            Unsaved edits and results will be lost. Original files and downloads
            on your device will stay in place.
          </p>
          <div className="row between">
            <button
              className="secondary"
              onClick={() => clear.current?.close()}
            >
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => {
                setDocs([]);
                select(0);
                setErrors([]);
                setNotice("");
                rename("");
                clear.current?.close();
              }}
            >
              Clear All Files
            </button>
          </div>
        </div>
      </dialog>
      {modal === "edit" && active && (
        <Editor
          doc={active}
          close={() => show("")}
          apply={(edit, alpha) => {
            patch(id, {
              edit,
              spec: alpha ? { ...s, format: "PNG", preset: basic.preset } : s,
              error: undefined,
              result: undefined,
            });
            show("");
          }}
        />
      )}
      {modal === "preview" && active && (
        <Preview doc={active} close={() => show("")} />
      )}
    </div>
  );
}
