"use client";

import { Check, Download, Image as ImageIcon, Plus, Search, WandSparkles, X } from "lucide-react";
import { type CSSProperties, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { CodeWindow } from "@/components/bootstrap/CodeWindow";
import type { WallIcon } from "@/components/bootstrap/data";
import { calm } from "@/components/bootstrap/motion";
import { shadesOf } from "@/components/home/shades";
import { Button } from "@/components/ui/button";
import { ANY_COLOUR, ColourButton } from "@/components/ui/colour-picker";
import { Segmented } from "@/components/ui/segmented";
import { SelectMenu } from "@/components/ui/select-menu";
import { CopyButton } from "@/components/ui-library/Code";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import type { Library } from "@/components/ui-library/useLibrary";
import { downloadBlob } from "@/lib/image/process";
import { COLORS, SIZES, buttonCode, iconCode, searchIcons, svgFile, type Icon, type IconColor, type IconFormat, type IconStyle } from "@/lib/icons/library";
import { svgToPng } from "@/lib/icons/maker";
import { WEIGHT_LABELS, parsePhosphorName } from "@/lib/icons/phosphor";
import { PHOSPHOR_LIBRARY, PHOSPHOR_WEIGHTS, type PhosphorWeight } from "@/lib/icons/phosphor-meta";
import { add, isTicked, openFile, startPicks, toggle, type Picks } from "@/lib/icons/picks";
import { SPRITE_FILE, SPRITE_LIMIT } from "@/lib/icons/sprite";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { cn } from "@/lib/utils";
import { countText, useFile } from "./IconSet";
import { IconSvg } from "./shared";

const PAGE = 240;
const FORMATS: { value: IconFormat; label: string }[] = [
  { value: "html", label: "HTML" },
  { value: "blade", label: "Blade" },
  { value: "svg", label: "SVG file" },
];
const COLOR_NAME: Record<(typeof COLORS)[number], string> = { text: "Text", primary: "Primary", success: "Success", danger: "Danger", muted: "Muted" };

export interface LibraryPrefs extends IconStyle {
  format: IconFormat;
  /** The weight is the choice: Phosphor has no stroke. */
  weight: PhosphorWeight;
}

/** Wide screens show the icon's details beside the grid; phones open them in a sheet. */
const WIDE = "(min-width: 1024px)";
function useWide() {
  return useSyncExternalStore(
    (on) => {
      const mq = window.matchMedia(WIDE);
      mq.addEventListener("change", on);
      return () => mq.removeEventListener("change", on);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}

/** Any number: typed text is kept as typed, and used once it's a number above zero. */
function Free({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    setText((t) => (Number(t) === value ? t : String(value)));
  }, [value]);
  return (
    <input
      type="number"
      step="any"
      min="0"
      aria-label={label}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        const n = Number(e.target.value);
        if (n > 0) onChange(n);
      }}
    />
  );
}

/** The lines Phosphor's icons are drawn on: a grid, the circle, and the square. */
function Guides() {
  const far = [-900, 1156];
  return (
    <svg className="ic-guides" viewBox="0 0 256 256" fill="none" stroke="currentColor" aria-hidden="true">
      <path strokeOpacity=".22" d={Array.from({ length: 65 }, (_, i) => `M${i * 32 - 896} -200V456`).join("") + Array.from({ length: 9 }, (_, i) => `M${far[0]} ${i * 32}H${far[1]}`).join("")} />
      <g strokeOpacity=".6">
        <circle cx="128" cy="128" r="96" />
        <rect x="40" y="40" width="176" height="176" />
        <path d="M0 0 256 256M256 0 0 256" />
      </g>
    </svg>
  );
}

export function IconLibrary({
  icons,
  all,
  prefs,
  setPrefs,
  selected,
  select,
  lib,
  seed,
  picks,
  setPicks,
  builtIn,
  getFile,
  stop,
  picking,
  sample,
  openInMaker,
}: {
  /** The icons shown in the grid: one weight of Phosphor. */
  icons: Icon[];
  /** Every icon loaded, for the ticked ones (they can be of either set and any weight). */
  all: Icon[];
  prefs: LibraryPrefs;
  setPrefs: (p: Partial<LibraryPrefs>) => void;
  selected: Icon;
  select: (name: string) => void;
  lib: Library;
  seed?: { q: string } | null;
  picks: Picks;
  setPicks: (p: Picks) => void;
  /** The icons the components draw by themselves. */
  builtIn: string[];
  getFile: () => void;
  /** Leaves the ticking. The ticks are kept. */
  stop: () => void;
  /** One icon in every weight, for the weight buttons. */
  sample: WallIcon["inner"];
  /** Ticking icons for your file. Without it, this is the plain library. */
  picking: boolean;
  /** Opens the icon maker with this icon, in its weight. */
  openInMaker: (icon: Icon) => void;
}) {
  const ticked = useMemo(() => new Set(picks.names), [picks.names]);
  const { size: fileSize, count } = useFile(picks, all);
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ bad: boolean; text: string } | null>(null);
  const read = async (file: File) => {
    const opened = file.size > SPRITE_LIMIT ? null : openFile(await file.text());
    if (!opened) return setMessage({ bad: true, text: `${file.name} isn't an icon file. Choose your ${SPRITE_FILE}.` });
    setPicks(opened);
    setMessage({ bad: false, text: `Read ${file.name}. Its ${opened.names.length === 1 ? "icon is" : `${opened.names.length} icons are`} ticked. Tick more to add them.` });
  };
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (seed) setQuery(seed.q);
  }, [seed]);
  const [category, setCategory] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [sheet, setSheet] = useState(false);
  const wide = useWide();
  const opener = useRef<HTMLElement | null>(null);
  const closeSheet = () => {
    setSheet(false);
    opener.current?.focus();
  };
  const q = useDeferredValue(query);
  const found = useMemo(() => searchIcons(icons, q, category), [icons, q, category]);
  /** How many icons each category has. */
  const counts = useMemo(() => PHOSPHOR_LIBRARY.categories.map((c) => [c, icons.filter((i) => i.categories.includes(c)).length] as const), [icons]);
  const rootRef = useRef<HTMLElement>(null);
  /** A new list starts at its first icon, not where the old one was left. */
  const toStart = () => rootRef.current!.getBoundingClientRect().top < 0 && rootRef.current!.scrollIntoView({ behavior: "instant" });
  const look = (text: string) => {
    setQuery(text);
    setLimit(PAGE);
    toStart();
  };
  const searchRef = useRef<HTMLInputElement>(null);
  const wallRef = useRef<HTMLUListElement>(null);
  // A new weight goes over the icons on the screen as a wave.
  const weightShown = parsePhosphorName(icons[0].name)!.weight;
  const wore = useRef(weightShown);
  useEffect(() => {
    if (wore.current === weightShown) return;
    wore.current = weightShown;
    if (calm() || !wallRef.current) return;
    const cells = [...wallRef.current.children].map((c) => [c, c.getBoundingClientRect()] as const).filter(([, r]) => r.bottom > 0 && r.top < innerHeight);
    for (const [c, r] of cells) c.querySelector("svg")!.animate([{ transform: "none" }, { transform: "scale(0.55)", offset: 0.35 }, { transform: "none" }], { duration: 420, delay: (r.left - cells[0][1].left + r.top - cells[0][1].top) * 0.22, easing: "ease-out" });
  }, [weightShown]);
  const closeRef = useRef<HTMLButtonElement>(null);

  // "/" jumps to the search box; Escape closes the sheet on phones.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement as HTMLElement | null)?.tagName ?? "")) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape" && document.querySelector('[role="dialog"][aria-modal="true"]')) closeSheet();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!sheet) return;
    closeRef.current?.focus();
    // The page behind the sheet stays still.
    const was = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = was;
    };
  }, [sheet]);
  useEffect(() => {
    if (wide) setSheet(false);
  }, [wide]);

  const pick = (name: string, from: HTMLElement) => {
    select(name);
    opener.current = from;
    if (!wide) setSheet(true);
  };

  const style: IconStyle = {
    size: prefs.size,
    color: prefs.color,
  };
  const code = prefs.format === "blade" ? iconCode(selected, prefs.format, style) : formatHtml(iconCode(selected, prefs.format, style));
  const btnFormat = prefs.format === "svg" ? "html" : prefs.format;
  const btnCode = btnFormat === "blade" ? buttonCode(selected, btnFormat) : formatHtml(buttonCode(selected, btnFormat));
  const own = prefs.color.startsWith("#") ? prefs.color : "";
  const { primary, success, danger } = lib.theme.settings.colors;
  const named = prefs.color as (typeof COLORS)[number];
  const pngColor = own || { text: "#18181b", muted: "#71717a", primary, success, danger }[named];
  /** The same colours on this page, where text can be light. */
  const onPage = { text: "var(--foreground)", muted: "var(--muted-foreground)", primary, success, danger };
  const paint = own || onPage[named];
  const savePng = async () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" fill="${pngColor}">${selected.inner}</svg>`;
    downloadBlob(await svgToPng(svg, 256), `${selected.name}.png`);
  };
  const demoIcon = `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${selected.inner}</svg>`;
  const demo = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:14px">
<button type="button" class="ui-btn">${demoIcon}Add to cart</button>
<button type="button" class="ui-btn ui-btn-outline">Checkout${demoIcon}</button>
<button type="button" class="ui-btn ui-btn-icon" aria-label="Open cart" title="Open cart">${demoIcon}</button>
</div>`;

  const chosen = isTicked(ticked, selected);
  const panel = (
    <>
      <div className="ic-name">
        <h2>{selected.name}</h2>
        {picking && (
          <button type="button" aria-pressed={chosen} onClick={() => setPicks(toggle(picks, selected))} className="ic-plain">
            {chosen && <Check aria-hidden="true" />}
            {chosen ? "Ticked" : "Tick it"}
          </button>
        )}
        <CopyButton text={selected.name} label={`Copy the name ${selected.name}`} className="ic-plain" />
        {!wide && (
          <button ref={closeRef} type="button" onClick={closeSheet} aria-label="Close" className="ic-x">
            <X aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="ic-sheet" style={{ color: paint }}>
        <Guides />
        <IconSvg key={selected.name} icon={selected} size={224} />
      </div>
      <div role="group" aria-label="Icon size" className="ic-sizes">
        {SIZES.map((s) => (
          <button key={s} type="button" aria-pressed={prefs.size === s} onClick={() => setPrefs({ size: s })}>
            <IconSvg icon={selected} size={s} />
            {s}
          </button>
        ))}
      </div>
      <div className="ic-any">
        Another size
        <span>
          <Free label="Any size in pixels" value={prefs.size} onChange={(size) => setPrefs({ size })} /> px
        </span>
      </div>
      <div role="group" aria-label="Icon colour" className="ic-colours">
        {COLORS.map((c) => (
          <button key={c} type="button" aria-pressed={prefs.color === c} onClick={() => setPrefs({ color: c })}>
            <i style={{ background: onPage[c] }} aria-hidden="true" />
            {COLOR_NAME[c]}
          </button>
        ))}
        <ColourButton
          value={own || "#6d28d9"}
          onChange={(hex) => setPrefs({ color: hex as IconColor })}
          label="Your own colour"
          swatches={(["primary", "success", "warning", "danger", "info"] as const).map((n) => ({ name: n, hex: lib.theme.settings.colors[n] }))}
          swatchesTitle="Theme colours"
          className="ic-own"
          style={{ background: own || ANY_COLOUR }}
        >
          <Plus aria-hidden="true" />
        </ColourButton>
      </div>

      <div className="ic-part">
        <Segmented label="Code for" value={prefs.format} onChange={(format) => setPrefs({ format })} options={FORMATS} />
        <CodeWindow
          file={prefs.format === "svg" ? `${selected.name}.svg` : prefs.format === "blade" ? "page.blade.php" : "page.html"}
          code={code}
          copy={`Copy ${selected.name} as ${FORMATS.find((f) => f.value === prefs.format)!.label}`}
        />
        <p className="ic-small">
          {prefs.format === "blade" ? (
            <>
              It draws from your {SPRITE_FILE}, which needs this icon. Screen readers skip it. If the icon alone says what something means, add <code>label=&quot;…&quot;</code>.
            </>
          ) : prefs.format === "svg" ? (
            <>This is the whole drawing, so it needs no other file. It takes the colour of the text around it.</>
          ) : (
            <>
              It needs ui.css, and this icon in your {SPRITE_FILE}. Screen readers skip it. If a button has only an icon, give the button an <code>aria-label</code>.
            </>
          )}
        </p>
        {selected.aliases.length > 0 && <p className="ic-small">Also called {selected.aliases.join(", ")}.</p>}
      </div>

      <div className="ic-acts">
        <button type="button" onClick={() => downloadBlob(new Blob([svgFile(selected, style)], { type: "image/svg+xml" }), `${selected.name}.svg`)}>
          <Download aria-hidden="true" /> SVG
        </button>
        <button type="button" onClick={savePng}>
          <ImageIcon aria-hidden="true" /> PNG
        </button>
        <button type="button" onClick={() => openInMaker(selected)}>
          <WandSparkles aria-hidden="true" /> Open in Icon maker
        </button>
      </div>

      <div className="ic-part">
        <h3>In a button</h3>
        <div className="ic-frame">
          <LazyFrame title={`${selected.name} in buttons`} html={demo} theme={{ css: lib.css, mode: "light", font: lib.font }} minHeight={66} />
        </div>
        <CodeWindow file={btnFormat === "blade" ? "page.blade.php" : "page.html"} code={btnCode} copy={`Copy the buttons with ${selected.name}`} />
        <p className="ic-small">
          A button with only an icon needs a {btnFormat === "blade" ? <code>label</code> : <code>aria-label</code>}. Screen readers read it out.
        </p>
      </div>
    </>
  );

  const weights = (
    <div className="cp-groups" role="group" aria-label="Icon weight">
      <ul>
        {PHOSPHOR_WEIGHTS.map((w) => (
          <li key={w}>
            <button type="button" aria-pressed={prefs.weight === w} onClick={() => setPrefs({ weight: w })}>
              <svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sample[w] }} />
              {WEIGHT_LABELS[w]}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
  const choose = (c: string | null) => {
    setCategory(c);
    setLimit(PAGE);
    toStart();
  };

  return (
    <section ref={rootRef} aria-label="Icon library">
      <div className="cp-bar ic-bar">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            searchRef.current!.blur();
          }}
        >
          <Search aria-hidden="true" />
          <input
            ref={searchRef}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => look(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && look("")}
            placeholder="Find an icon"
            aria-label="Search icons"
          />
          {query ? (
            <button type="button" aria-label="Clear the search" onClick={() => (look(""), searchRef.current!.focus())}>
              <X aria-hidden="true" />
            </button>
          ) : (
            wide && <kbd aria-hidden="true">/</kbd>
          )}
        </form>
        <div className="ic-pick">
          <SelectMenu label="Category" value={category ?? ""} onChange={(c) => choose(c || null)} items={[{ value: "", label: "All categories" }, ...counts.map(([c, n]) => ({ value: c, label: c, tag: String(n) }))]} />
        </div>
        {weights}
      </div>
      <div className="cp-bar ic-below">{weights}</div>

      <div className="ic-view">
        <div className="ic-cols">
          <div className="ic-left">
            <div role="group" aria-label="Categories" className="ic-cats">
              <button type="button" aria-pressed={!category} onClick={() => choose(null)}>
                All <span>{icons.length.toLocaleString("en")}</span>
              </button>
              {counts.map(([c, n]) => (
                <button key={c} type="button" aria-pressed={category === c} onClick={() => choose(c)}>
                  {c} <span>{n}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="ic-main">
            <div className="ic-line">
              <p aria-live="polite">{found.length === icons.length ? `${icons.length.toLocaleString("en")} icons` : `${found.length.toLocaleString("en")} of ${icons.length.toLocaleString("en")} icons`}</p>
              {picking && (
                <div>
                  <button type="button" onClick={() => setPicks(add(picks, builtIn))} className="ic-plain">
                    Tick the icons components use
                  </button>
                  <button type="button" onClick={() => fileRef.current?.click()} className="ic-plain">
                    Open my icon file
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".svg,image/svg+xml"
                    aria-label="Your icon file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void read(file);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPicks(startPicks([]));
                      setMessage(null);
                    }}
                    className="ic-plain"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
            {picking && message && (
              <p role={message.bad ? "alert" : "status"} className={cn("ic-said", message.bad ? "ic-bad" : "ic-good")}>
                {message.text}
              </p>
            )}
            {found.length === 0 ? (
              <div className="cp-none">
                <p>
                  <b>No icons match “{query}”.</b>
                </p>
                <p>
                  Try a simpler word, like{" "}
                  {["user", "arrow", "file"].map((w, i) => (
                    <span key={w}>
                      {i > 0 && ", "}
                      <button type="button" onClick={() => look(w)}>
                        {w}
                      </button>
                    </span>
                  ))}
                  {category && (
                    <>
                      , or{" "}
                      <button type="button" onClick={() => setCategory(null)}>
                        search all categories
                      </button>
                    </>
                  )}
                  .
                </p>
              </div>
            ) : (
              <ul ref={wallRef} className="cp-grid ic-wall" style={{ color: paint }}>
                {found.slice(0, limit).map((icon) => {
                  const on = picking && isTicked(ticked, icon);
                  return (
                    <li key={icon.base}>
                      <button type="button" aria-pressed={icon.name === selected.name} title={icon.name} onClick={(e) => pick(icon.name, e.currentTarget)}>
                        <IconSvg icon={icon} size={32} />
                        <span>{icon.base}</span>
                      </button>
                      {picking && (
                        <button type="button" aria-label={`Tick ${icon.name}`} aria-pressed={on} onClick={() => setPicks(toggle(picks, icon))} className="ic-tick">
                          <span className="ic-box">
                            <Check strokeWidth={3} aria-hidden="true" />
                          </span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {found.length > limit && (
              <button type="button" onClick={() => setLimit((l) => l + 480)} className="ic-more">
                Show more ({(found.length - limit).toLocaleString("en")} left)
              </button>
            )}
          </div>

          {wide ? (
            <div>
              <aside aria-label={`Icon: ${selected.name}`} className="ic-side">
                {panel}
              </aside>
            </div>
          ) : (
            sheet &&
            createPortal(
              // On body, so nothing on the page is above it. It takes the page's own colours and measures along.
              <div className="fp bp cp ic" style={shadesOf("bootstrap") as CSSProperties}>
                <div className="ic-shade" onClick={closeSheet} aria-hidden="true" />
                <div role="dialog" aria-modal="true" aria-label={`Icon: ${selected.name}`} className="ic-up">
                  {panel}
                </div>
              </div>,
              document.body,
            )
          )}
        </div>
      </div>

      {picking && (
        <div className="ic-got">
          <p role="status" aria-label="Your icons">
            <b>{countText(count)}</b>
            <span>File size {fileSize}</span>
          </p>
          <div>
            <button type="button" onClick={stop} className="ic-plain">
              Back to the library
            </button>
            <Button onClick={getFile} disabled={!count && !picks.others.length}>
              Get these icons
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
