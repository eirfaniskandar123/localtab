"use client";

import { Check, ChevronLeft, ChevronRight, Download, Plus, Search } from "lucide-react";
import { type CSSProperties, memo, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Choose } from "@/components/theme-builder/parts";
import { Button } from "@/components/ui/button";
import { ANY_COLOUR, ColourButton } from "@/components/ui/colour-picker";
import { SelectMenu } from "@/components/ui/select-menu";
import type { Library } from "@/components/ui-library/useLibrary";
import { COLORS, searchIcons, type Icon, type IconColor, type IconFormat } from "@/lib/icons/library";
import { pageNumbers, perPage } from "@/lib/icons/pages";
import { WEIGHT_LABELS } from "@/lib/icons/phosphor";
import { PHOSPHOR_LIBRARY, PHOSPHOR_WEIGHTS, type PhosphorWeight } from "@/lib/icons/phosphor-meta";
import { add, isTicked, openFile, startPicks, toggle, type Picks } from "@/lib/icons/picks";
import { SPRITE_FILE, SPRITE_LIMIT } from "@/lib/icons/sprite";
import { IconCard } from "./IconCard";
import { Slide } from "./IconParts";
import { countText, useFile } from "./IconSet";
import { IconSvg } from "./shared";

const EVERY = "every";
const WEIGHTS = PHOSPHOR_WEIGHTS.map((w) => [w, WEIGHT_LABELS[w]] as const);
const COLOR_NAME: Record<(typeof COLORS)[number], string> = { text: "Text", primary: "Primary", success: "Success", danger: "Danger", muted: "Muted" };

export interface LibraryPrefs {
  size: number;
  color: IconColor;
  format: IconFormat;
  /** The weight is the choice: Phosphor has no stroke. */
  weight: PhosphorWeight;
}

/** Wide screens show the icon's details beside the icons. Smaller ones open them in a sheet. */
const WIDE = "(min-width: 960px)";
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
    <label className="ic-px">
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
      px
    </label>
  );
}

/** One icon of the list. The list sets the size and the colour, so a change of those draws nothing again. */
const Tile = memo(function Tile({ icon, n, picked, tick, onPick, onTick }: { icon: Icon; n: number; picked: boolean; /** Undefined: nothing is being ticked. */ tick?: boolean; onPick: (name: string, from: HTMLElement) => void; onTick: (icon: Icon) => void }) {
  return (
    <li style={{ "--n": Math.min(n, 60) } as CSSProperties} data-ticked={tick || undefined}>
      <button type="button" aria-pressed={picked} title={icon.name} onClick={(e) => onPick(icon.name, e.currentTarget)}>
        <span>
          <IconSvg icon={icon} />
        </span>
        <small>{icon.base ?? icon.name}</small>
      </button>
      {tick !== undefined && (
        <button type="button" className="ic-tick" aria-label={`Tick ${icon.name}`} aria-pressed={tick} onClick={() => onTick(icon)}>
          <i>
            <Check strokeWidth={3} aria-hidden="true" />
          </i>
        </button>
      )}
    </li>
  );
});

/** To the page before or after this one. At either end the button stays, so the keyboard keeps its place. */
function Step({ to, page, pages, go }: { to: 1 | -1; page: number; pages: number; go: (page: number) => void }) {
  const off = to < 0 ? page === 1 : page === pages;
  return (
    <button type="button" aria-label={to < 0 ? "Previous page" : "Next page"} aria-disabled={off || undefined} onClick={() => !off && go(page + to)}>
      {to < 0 ? <ChevronLeft aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
    </button>
  );
}

export function IconLibrary({
  icons,
  all,
  prefs,
  setPrefs,
  weight,
  selected,
  select,
  lib,
  seed,
  picks,
  setPicks,
  builtIn,
  getFile,
  ask,
  picking,
  openInMaker,
}: {
  /** The icons in the list: one weight of Phosphor. */
  icons: Icon[];
  /** Every icon loaded, for the ticked ones (they can be of any weight). */
  all: Icon[];
  prefs: LibraryPrefs;
  setPrefs: (p: Partial<LibraryPrefs>) => void;
  /** The weight those are in. It isn't the one you chose while that one is still loading. */
  weight: PhosphorWeight;
  selected: Icon;
  select: (name: string) => void;
  lib: Library;
  seed?: { q: string } | null;
  picks: Picks;
  setPicks: (p: Picks) => void;
  /** The icons the components draw by themselves. */
  builtIn: string[];
  getFile: () => void;
  /** Opens the ways to export. */
  ask: () => void;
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
  /** The first icon in view, not the page: when the window changes, a page holds more or fewer icons and you keep your place. */
  const [start, setStart] = useState(0);
  /** How many icons fit side by side, and whether the list is as narrow as on a phone. */
  const [room, setRoom] = useState({ columns: 8, narrow: false });
  const wallRef = useRef<HTMLUListElement>(null);
  const [sheet, setSheet] = useState(false);
  const wide = useWide();
  const opener = useRef<HTMLElement | null>(null);
  const closeSheet = useCallback(() => {
    setSheet(false);
    opener.current?.focus();
  }, []);
  const q = useDeferredValue(query);
  const found = useMemo(() => searchIcons(icons, q, category), [icons, q, category]);
  // A new search or category starts at its first page.
  const [listed, setListed] = useState({ q, category });
  if (listed.q !== q || listed.category !== category) {
    setListed({ q, category });
    setStart(0);
  }
  const per = perPage(room.columns, room.narrow ? 48 : 80);
  const pages = Math.max(1, Math.ceil(found.length / per));
  const page = Math.min(pages, Math.floor(start / per) + 1);
  const shown = found.slice((page - 1) * per, page * per);
  const searchRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const categories = useMemo(() => [{ value: EVERY, label: "All categories" }, ...PHOSPHOR_LIBRARY.categories.map((c) => ({ value: c as string, label: c as string, tag: String(icons.filter((i) => i.categories.includes(c)).length) }))], [icons]);
  // Each new weight, and each new page, goes over the icons as a wave.
  const [wave, setWave] = useState({ weight, n: 0 });
  if (wave.weight !== weight) setWave({ weight, n: wave.n + 1 });
  const go = (to: number) => {
    setStart((to - 1) * per);
    setWave((w) => ({ ...w, n: w.n + 1 }));
  };
  // A new search or page starts at the top of its icons, not in the help below them. In the same frame, so nothing flickers.
  const mainRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const last = useRef({ q, category, start });
  useLayoutEffect(() => {
    if (last.current.q === q && last.current.category === category && last.current.start === start) return;
    last.current = { q, category, start };
    const top = mainRef.current!.getBoundingClientRect().top - barRef.current!.offsetHeight;
    if (top < 0) window.scrollBy({ top, behavior: "instant" });
  }, [q, category, start]);
  // Full rows: the number of icons on a page follows the number of columns.
  const none = found.length === 0;
  useLayoutEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    const measure = () => {
      const columns = getComputedStyle(wall).gridTemplateColumns.split(" ").length;
      const narrow = wall.clientWidth < 560;
      setRoom((r) => (r.columns === columns && r.narrow === narrow ? r : { columns, narrow }));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(wall);
    return () => watch.disconnect();
  }, [none]);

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
  }, [closeSheet]);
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

  // The tiles keep these two for good, so they are not drawn again with every change around them.
  const now = useRef({ select, wide, picks, setPicks });
  useEffect(() => {
    now.current = { select, wide, picks, setPicks };
  });
  const pick = useCallback((name: string, from: HTMLElement) => {
    now.current.select(name);
    opener.current = from;
    if (!now.current.wide) setSheet(true);
  }, []);
  const flip = useCallback((icon: Icon) => now.current.setPicks(toggle(now.current.picks, icon)), []);

  const theme = lib.theme.settings.colors;
  const own = prefs.color.startsWith("#") ? prefs.color : "";
  /** Undefined for the text colour, which is black or white with the page. */
  const hexOf = (c: IconColor) => (c.startsWith("#") ? c : { text: undefined, muted: "#71717a", primary: theme.primary, success: theme.success, danger: theme.danger }[c as (typeof COLORS)[number]]);
  const colour = hexOf(prefs.color);

  const card = (
    <IconCard
      icon={selected}
      style={prefs}
      format={prefs.format}
      setFormat={(format) => setPrefs({ format })}
      colour={colour}
      lib={lib}
      tick={picking ? { on: isTicked(ticked, selected), flip: () => flip(selected) } : undefined}
      openInMaker={() => openInMaker(selected)}
      close={wide ? undefined : closeSheet}
      closeRef={closeRef}
    />
  );

  return (
    <section aria-label="Icon library" className="ic-library" data-picking={picking ? "" : undefined}>
      <div ref={barRef} className="ic-find">
        <label>
          <Search aria-hidden="true" />
          <input ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search icons, like cart or delete" aria-label="Search icons" autoComplete="off" />
          <kbd>/</kbd>
        </label>
        <SelectMenu
          label="Category"
          className="ic-category"
          value={category ?? EVERY}
          onChange={(c) => setCategory(c === EVERY ? null : c)}
          items={categories}
        />
        {!picking && (
          <Button className="ic-export h-10" aria-haspopup="dialog" onClick={ask}>
            <Download aria-hidden="true" /> Export icons
          </Button>
        )}
      </div>

      <div className="ic-look">
        <Choose label="Icon weight" value={prefs.weight} options={WEIGHTS} onPick={(weight) => setPrefs({ weight })} />
        <Slide name="Size" label="Icon size" min={16} max={48} value={prefs.size} onChange={(size) => setPrefs({ size })}>
          <Free label="Any size in pixels" value={prefs.size} onChange={(size) => setPrefs({ size })} />
        </Slide>
        <div role="group" aria-label="Icon colour" className="ic-colours">
          {COLORS.map((c) => (
            <button key={c} type="button" title={COLOR_NAME[c]} aria-pressed={prefs.color === c} onClick={() => setPrefs({ color: c })}>
              <i style={{ background: hexOf(c) ?? "var(--foreground)" }} aria-hidden="true" />
              {COLOR_NAME[c]}
            </button>
          ))}
          <ColourButton
            value={own || "#6d28d9"}
            onChange={(hex) => setPrefs({ color: hex as IconColor })}
            label="Your own colour"
            swatches={(["primary", "success", "warning", "danger", "info"] as const).map((n) => ({ name: n, hex: theme[n] }))}
            swatchesTitle="Theme colours"
            className={own ? "ic-own ic-own-on" : "ic-own"}
            style={{ background: own || ANY_COLOUR }}
          >
            {!own && <Plus aria-hidden="true" />}
          </ColourButton>
        </div>
      </div>

      <div ref={mainRef} className="ic-main">
        <div className="ic-list">
          <div className="ic-count">
            <p aria-live="polite">{found.length === icons.length ? `${icons.length.toLocaleString()} icons` : `${found.length.toLocaleString()} of ${icons.length.toLocaleString()} icons`}</p>
            {pages > 1 && (
              <nav aria-label="Pages, above the icons" className="ic-steps-by">
                <Step to={-1} page={page} pages={pages} go={go} />
                <span aria-live="polite">
                  Page {page} of {pages}
                </span>
                <Step to={1} page={page} pages={pages} go={go} />
              </nav>
            )}
            {picking && (
              <div>
                <Button variant="outline" className="h-9 px-3" onClick={() => setPicks(add(picks, builtIn))}>
                  Tick the icons components use
                </Button>
                <Button variant="outline" className="h-9 px-3" onClick={() => fileRef.current?.click()}>
                  Open my icon file
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".svg,image/svg+xml"
                  aria-label="Your icon file"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void read(file);
                  }}
                />
                <Button
                  variant="outline"
                  className="h-9 px-3"
                  onClick={() => {
                    setPicks(startPicks([]));
                    setMessage(null);
                  }}
                >
                  Clear
                </Button>
              </div>
            )}
          </div>
          {picking && message && (
            <p role={message.bad ? "alert" : "status"} className="ic-message" data-bad={message.bad ? "" : undefined}>
              {message.text}
            </p>
          )}
          {found.length === 0 ? (
            <div className="ic-none">
              <b>No icons match “{query}”.</b>
              <p>
                Try a simpler word, like{" "}
                {["user", "arrow", "file"].map((w, i) => (
                  <span key={w}>
                    {i > 0 && ", "}
                    <button type="button" onClick={() => setQuery(w)}>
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
            <ul ref={wallRef} tabIndex={-1} aria-label="Icons" className="ic-wall" aria-busy={weight !== prefs.weight || undefined} data-wave={wave.n ? (wave.n % 2 ? "odd" : "even") : undefined} style={{ "--s": `${Math.min(prefs.size, 48)}px`, color: colour } as CSSProperties}>
              {shown.map((icon, n) => (
                <Tile key={icon.base ?? icon.name} icon={icon} n={n} picked={icon === selected} tick={picking ? isTicked(ticked, icon) : undefined} onPick={pick} onTick={flip} />
              ))}
            </ul>
          )}
          {pages > 1 && (
            <nav
              aria-label="Pages"
              className="ic-pages"
              // The list goes back to its top, so the keyboard goes there too.
              onClick={(e) => (e.target as HTMLElement).closest("button:not([aria-disabled], [aria-current])") && wallRef.current?.focus({ preventScroll: true })}
            >
              <Step to={-1} page={page} pages={pages} go={go} />
              {pageNumbers(page, pages, room.narrow ? 5 : 7).map((n, i) =>
                n ? (
                  <button key={n} type="button" aria-label={`Page ${n}`} aria-current={n === page ? "page" : undefined} onClick={() => n !== page && go(n)}>
                    {n}
                  </button>
                ) : (
                  <span key={`gap${i}`} aria-hidden="true">
                    …
                  </span>
                ),
              )}
              <Step to={1} page={page} pages={pages} go={go} />
            </nav>
          )}
        </div>

        {wide ? (
          <div className="ic-side">
            <aside aria-label={`Icon: ${selected.name}`} className="ic-card">
              {card}
            </aside>
          </div>
        ) : (
          sheet &&
          createPortal(
            // On body, so that nothing on the page holds or covers it.
            <div className="cl ic ic-pop">
              <div className="ic-shade" onClick={closeSheet} aria-hidden="true" />
              <div role="dialog" aria-modal="true" aria-label={`Icon: ${selected.name}`} className="ic-card">
                {card}
              </div>
            </div>,
            document.body,
          )
        )}
      </div>

      {picking && (
        <div className="ic-yours">
          <p role="status" aria-label="Your icons">
            <b>{countText(count)}</b> <span>File size {fileSize}</span>
          </p>
          <Button onClick={getFile} disabled={!count && !picks.others.length}>
            Get these icons
          </Button>
        </div>
      )}
    </section>
  );
}
