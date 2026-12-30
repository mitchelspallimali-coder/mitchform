import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter/index.css";
import "./styles.css";
import {
  ChevronDown,
  Moon,
  Sun,
  Menu,
  X,
  BadgeCheck,
  UserRoundCheck,
  ShieldCheck,
  DropletOff,
  Minimize2,
  Scaling,
  Signature,
  Repeat2,
  FileCheck2,
  Target,
  CloudUpload,
  SlidersHorizontal,
  Download,
  Plus,
} from "lucide-react";
import { tools, info, guides, faq } from "./content";
import Workspace from "./Workspace";
import { read, save } from "./model";
const icons = [Minimize2, Scaling, Signature, Repeat2, FileCheck2, Target];
const home = "Get your documents application-ready.";
const intro =
  "Resize, compress and validate your photos and signatures for online applications. Free, private and processed directly on your device.";
function Logo() {
  return (
    <a href="/" className="logo">
      <img alt="" src="/mark.svg" />
      MitchForm
    </a>
  );
}
function Header() {
  const [dark, theme] = useState(() => read("dark", false)),
    [menu, open] = useState(false),
    [mobile, setMobile] = useState(false);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    save("dark", dark);
  }, [dark]);
  useEffect(() => {
    function close(e: Event) {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (
        e instanceof KeyboardEvent ||
        !header.current?.contains(e.target as Node) ||
        (e.target as Element).closest("a")
      ) {
        open(false);
        setMobile(false);
      }
    }
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    document.addEventListener("focusin", closeOutside);
    function closeOutside(e: FocusEvent) {
      if (!header.current?.contains(e.target as Node)) {
        open(false);
        setMobile(false);
      }
    }
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
      document.removeEventListener("focusin", closeOutside);
    };
  }, []);
  return (
    <header ref={header}>
      <div className="shell row between">
        <Logo />
        <div className="row navwrap">
          <nav className={mobile ? "open" : ""}>
            <div className="toolmenu">
              <button aria-expanded={menu} onClick={() => open(!menu)}>
                Tools
                <ChevronDown />
              </button>
              {menu && (
                <div className="dropdown">
                  {tools.map(([slug, title], i) => {
                    const Icon = icons[i];
                    return (
                      <a key={slug} href={"/" + slug}>
                        <Icon />
                        {title}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
            <a href="/#how-it-works">How it Works</a>
            <a href="/#faq">FAQ</a>
          </nav>
          <div className="themes">
            <button
              className="theme"
              aria-label={dark ? "Light mode" : "Dark mode"}
              onClick={() => theme(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="hamburger"
              aria-label="Navigation"
              aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
function ToolPicker({ current }: { current: string }) {
  return (
    <section id="tools" aria-labelledby="tools-title">
      <h2 id="tools-title">All tools</h2>
      <div className="toolgrid">
        {tools.map(([slug, title], i) => {
          const Icon = icons[i];
          return (
            <a
              key={slug}
              href={"/" + slug}
              aria-current={slug === current ? "page" : undefined}
            >
              <span>
                <Icon />
              </span>
              {title}
            </a>
          );
        })}
      </div>
    </section>
  );
}
function Resources() {
  return (
    <>
      <section className="section" id="how-it-works">
        <h2>How it works</h2>
        <div className="steps">
          <div>
            <CloudUpload />
            <h3>Add your images</h3>
            <p>
              Choose a document type. Select files, drop them into the workspace
              or paste an image from your clipboard.
            </p>
          </div>
          <div>
            <SlidersHorizontal />
            <h3>Set the requirements</h3>
            <p>
              Enter the limits from your form or start with an example preset.
              Review the checks and edit the crop if needed.
            </p>
          </div>
          <div>
            <Download />
            <h3>Fix and download</h3>
            <p>
              Choose Fix Document for any file that needs adjustment. Preview
              the result, then save a copy or download a batch as a ZIP.
            </p>
          </div>
        </div>
      </section>
      <section className="section" id="faq">
        <h2>Frequently asked questions</h2>
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <section className="section">
        <h2>Guides</h2>
        <div className="guides">
          {guides.map(([slug, title]) => (
            <a key={slug} href={"/" + slug}>
              {title}
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
function App() {
  const [path, go] = useState(location.pathname);
  const slug = path.split("/")[1],
    tool = tools.find((t) => t[0] === slug),
    guide = guides.find((t) => t[0] === slug),
    page = guide || info.find((t) => t[0] === slug);
  useEffect(() => {
    function nav(chooseTool = false) {
      go(location.pathname);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (location.hash)
            document.getElementById(location.hash.slice(1))?.scrollIntoView();
          else if (
            chooseTool &&
            window.matchMedia("(max-width: 880px)").matches
          )
            document.querySelector(".hero")?.scrollIntoView();
          else window.scrollTo(0, 0);
        }),
      );
    }
    function handle(e: MouseEvent) {
      const a = (e.target as Element).closest("a");
      if (
        !a ||
        a.origin !== location.origin ||
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey ||
        a.pathname === "/licenses.txt" ||
        a.download ||
        a.hasAttribute("download")
      )
        return;
      e.preventDefault();
      history.pushState({}, "", a.href);
      nav(!!a.closest("#tools, .toolmenu"));
    }
    const restore = () => nav();
    document.addEventListener("click", handle);
    window.addEventListener("popstate", restore);
    nav();
    return () => {
      document.removeEventListener("click", handle);
      window.removeEventListener("popstate", restore);
    };
  }, []);
  useEffect(() => {
    document.title = (tool?.[1] || page?.[1] || home) + " | MitchForm";
    const description = tool?.[2] || page?.[guide ? 3 : 2] || intro;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", description);
    document
      .querySelector('meta[property="og:description"]')
      ?.setAttribute("content", description);
    document
      .querySelector('meta[property="og:title"]')
      ?.setAttribute("content", document.title);
  }, [path]);
  return (
    <>
      <Header />
      <main className="shell">
        <div hidden={!!page}>
          <ToolPicker current={slug} />
          <section className="hero">
            <h1>
              {tool ? (
                tool[1]
              ) : (
                <>
                  Get your documents <span>application-ready.</span>
                </>
              )}
            </h1>
            <p>
              {tool ? (
                tool[2]
              ) : (
                <>
                  Resize, compress and validate your photos and signatures for
                  online applications. <br />
                  Free, private and processed directly on your device.
                </>
              )}
            </p>
            <div className="benefits">
              <span>
                <BadgeCheck />
                Free forever
              </span>
              <span>
                <UserRoundCheck />
                No sign-up
              </span>
              <span>
                <ShieldCheck />
                On-device processing
              </span>
              <span>
                <DropletOff />
                No watermarks
              </span>
            </div>
          </section>
        </div>
        <div hidden={!!page} inert={!!page}>
          <Workspace route={tool?.[0] || ""} />
        </div>
        {page ? (
          <article className="stack">
            <h1>{page[1]}</h1>
            {page.slice(guide ? 3 : 2).map((p) => (
              <p key={p}>{p}</p>
            ))}
            {slug === "open-source" && (
              <a
                className="underline"
                href="/licenses.txt"
                target="_blank"
                rel="noopener"
              >
                Read license notices
              </a>
            )}
            <a className="primary" href={guide ? "/" + guide[2] : "/"}>
              {guide
                ? "Open " + tools.find((t) => t[0] === guide[2])?.[1]
                : "Open MitchForm"}
            </a>
          </article>
        ) : (
          <Resources />
        )}
      </main>
      <footer>
        <div className="shell row between">
          <div>
            <Logo />
            <p>By MitchStudio · v1.0.0</p>
          </div>
          <div className="row">
            {info.map(([p, t]) => (
              <a key={p} href={"/" + p}>
                {t}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
