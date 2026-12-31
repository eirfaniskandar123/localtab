"use client";

import { Check, Copy, Upload, X } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, memo, type KeyboardEvent, type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Choose } from "@/components/theme-builder/parts";
import { nameOf } from "@/components/theme-builder/names";
import { Button } from "@/components/ui/button";
import { SelectMenu } from "@/components/ui/select-menu";
import { CODE_KINDS, type CodeKind, codeOf, variablesOf } from "@/lib/colours/codes";
import type { Family } from "@/lib/colours/families";
import { setThemeToOpen } from "@/lib/store/handoff";
import { DEFAULT_THEME, keepShownTheme, readShownTheme, readUiThemes, SHOWN_THEME_KEY, type ShownTheme, type StoredUiTheme, UI_THEMES_KEY } from "@/lib/ui-theme/library";
import { openUiCss } from "@/lib/ui-theme/open-file";
import { buildScale, inkOn } from "@/lib/ui-theme/scale";
import { colorHex, colorNames, SHADES, type UiSettings } from "@/lib/ui-theme/settings";
import { UI_VERSION } from "@/lib/ui-theme/versions";

const KEY = "localtab:colour-code";
const KINDS = CODE_KINDS.map((k) => [k, k.toUpperCase()] as const);

/** The shade whose code is showing. `lift` holds it above a finger, which would cover it. */
interface Now {
  row: string;
  at: number;
  lift: boolean;
}
/** What was copied last, or couldn't be: one shade of a row, or all of them. */
interface Done {
  row: string;
  at: number | null;
  ok: boolean;
}

const savedAs = (id: string) => `saved:${id}`;
const themeFamilies = (s: UiSettings): Family[] => colorNames(s).map((id) => ({ id, name: nameOf(id), shades: buildScale(colorHex(s, id)).shades }));

/** `row` is its own name on the page: a theme can have a teal too. */
const Row = memo(function Row({ row, family, kind, now, done, onNow, onCopy }: { row: string; family: Family; kind: CodeKind; now: Now | null; done: Done | null; onNow: (now: Now | null) => void; onCopy: (row: string, at: number | null, text: string, said: string) => void }) {
  const { id, name, shades } = family;
  const strip = useRef<HTMLDivElement>(null);
  // Safari's click doesn't say that it came from a finger, so the press before it does.
  const finger = useRef(false);
  // Tab goes to one shade of a row, and the arrow keys to the others.
  const [stop, setStop] = useState(5);
  const at = now?.at ?? null;
  const shade = at === null ? null : SHADES[at];
  const code = shade && codeOf(shades[shade], kind);
  const copied = done?.ok === true && done.at !== null && done.at === at;
  const allCopied = done?.ok === true && done.at === null;

  const move = (e: KeyboardEvent) => {
    const to = { ArrowLeft: stop - 1, ArrowRight: stop + 1, Home: 0, End: 10 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    strip.current!.querySelectorAll("button")[Math.max(0, Math.min(10, to))].focus();
  };
  const leave = (e: PointerEvent) => e.pointerType !== "touch" && onNow(null);

  return (
    <li className="cl-row">
      <div className="cl-name">
        <h3>{name}</h3>
        <button type="button" onClick={() => onCopy(row, null, variablesOf(id, shades, kind), `all 11 shades of ${id}`)} aria-label={`Copy all 11 shades of ${name} as CSS variables`}>
          {allCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {allCopied ? "Copied" : "Copy all 11"}
        </button>
      </div>
      <div ref={strip} role="toolbar" aria-label={`${name} shades`} className="cl-strip" onKeyDown={move} onPointerDown={(e) => (finger.current = e.pointerType === "touch")} onPointerLeave={leave}>
        {SHADES.map((s, i) => (
          <button
            key={s}
            type="button"
            tabIndex={i === stop ? 0 : -1}
            aria-label={`Copy ${id}-${s}, ${codeOf(shades[s], kind)}`}
            style={{ background: shades[s] }}
            onPointerEnter={(e) => e.pointerType !== "touch" && onNow({ row, at: i, lift: false })}
            onFocus={(e) => {
              setStop(i);
              if (e.currentTarget.matches(":focus-visible")) onNow({ row, at: i, lift: false });
            }}
            onBlur={() => onNow(null)}
            onClick={(e) => {
              onNow({ row, at: i, lift: finger.current && e.detail > 0 });
              onCopy(row, i, codeOf(shades[s], kind), codeOf(shades[s], kind));
            }}
          />
        ))}
        {shade && (
          <div className="cl-now" data-kind={kind} data-lift={now!.lift ? "" : undefined} aria-hidden="true" style={{ "--at": at, background: shades[shade], color: inkOn(shades[shade]) } as CSSProperties}>
            <span>
              {copied ? "Copied" : `${id}-${shade}`}
              {copied ? <Check /> : <Copy />}
            </span>
            <code>{code}</code>
          </div>
        )}
      </div>
    </li>
  );
});

/** Every colour in eleven shades. Point at one to see its code, and click or tap to copy it. */
export function ColourLibrary({ colours, greys }: { colours: Family[]; greys: Family[] }) {
  const [kind, setKind] = useState<CodeKind>("hex");
  const [now, setNow] = useState<Now | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [said, setSaid] = useState("");
  // Which theme the first rows show: "default", "file" for a ui.css you opened, or the id of a theme saved in Theme Builder.
  const [source, setSource] = useState("default");
  const [opened, setOpened] = useState<ShownTheme | null>(null);
  const [saved, setSaved] = useState<StoredUiTheme[]>([]);
  const [problem, setProblem] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const timer = useRef(0);

  useEffect(() => {
    try {
      const last = localStorage.getItem(KEY) as CodeKind;
      if (CODE_KINDS.includes(last)) setKind(last);
      const themes = readUiThemes(localStorage.getItem(UI_THEMES_KEY));
      setSaved(themes);
      const shown = readShownTheme(sessionStorage.getItem(SHOWN_THEME_KEY));
      const known = themes.find((t) => t.id === shown?.themeId);
      if (!known) setOpened(shown);
      if (shown?.on) setSource(known ? savedAs(known.id) : "file");
    } catch {
      /* storage blocked: HEX codes and the default theme */
    }
    return () => clearTimeout(timer.current);
  }, []);

  const pick = (k: CodeKind) => {
    setKind(k);
    try {
      localStorage.setItem(KEY, k);
    } catch {
      /* storage blocked: the choice lasts for this visit */
    }
  };
  const copy = useCallback(async (row: string, at: number | null, text: string, what: string) => {
    const ok = await navigator.clipboard.writeText(text).then(
      () => true,
      () => false,
    );
    setDone({ row, at, ok });
    setSaid(ok ? `Copied ${what}.` : "Your browser blocked the copy. Allow the clipboard for this site, then try again.");
    clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => {
        setDone(null);
        setSaid("");
      },
      ok ? 1600 : 6000,
    );
  }, []);

  const theirs = saved.find((t) => savedAs(t.id) === source);
  const theme = (source === "file" ? opened?.settings : theirs?.settings) ?? DEFAULT_THEME.settings;
  const own = theme !== DEFAULT_THEME.settings;
  const mine = useMemo(() => themeFamilies(theme), [theme]);
  const fileName = opened?.settings.name || "My ui.css";

  /** The Components and Icons pages show the same theme in this tab. */
  const show = (to: string) => {
    setProblem("");
    setSource(to);
    const t = saved.find((s) => savedAs(s.id) === to);
    if (t) keepShownTheme({ settings: t.settings, themeId: t.id, on: true, version: UI_VERSION });
    else keepShownTheme(opened && { ...opened, on: to === "file" });
  };
  const openFile = async (file: File) => {
    const read = await openUiCss(file);
    if ("problem" in read) return setProblem(read.problem);
    setProblem("");
    setOpened({ ...read, on: true });
    setSource("file");
    keepShownTheme({ ...read, on: true });
  };
  const closeFile = () => {
    setOpened(null);
    if (source !== "file") return;
    setSource("default");
    keepShownTheme(null);
  };
  const dotOf = (s: UiSettings) => s.colors.primary;

  const rows = (families: Family[], of: "theme" | "library") => (
    <ul>
      {families.map((f) => {
        const row = `${of}:${f.id}`;
        return <Row key={f.id} row={row} family={f} kind={kind} now={now?.row === row ? now : null} done={done?.row === row ? done : null} onNow={setNow} onCopy={copy} />;
      })}
    </ul>
  );

  return (
    <div className="cl-sheet">
      <div className="cl-bar">
        <Choose label="Code to copy" value={kind} options={KINDS} onPick={pick} />
        <div className="cl-numbers" aria-hidden="true">
          {SHADES.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      </div>
      <section aria-labelledby="your-theme">
        <div className="cl-group">
          <h2 id="your-theme">{own ? "Your theme" : "The default theme"}</h2>
          <p>
            {!own ? "The colours in ui.css until you choose your own." : theirs ? "The colours of a theme you saved in Theme Builder." : "The colours in your ui.css."}{" "}
            <Link href="/theme-builder" onClick={() => source === "file" && setThemeToOpen(theme)}>
              {own ? "Change them" : "Make your theme"}
            </Link>
          </p>
          <div className="cl-theme">
            {opened || saved.length > 0 ? (
              <SelectMenu
                label="Theme to show"
                className="w-full"
                value={source}
                onChange={show}
                items={[
                  { value: "default", label: "Default theme", dot: dotOf(DEFAULT_THEME.settings) },
                  ...(opened ? [{ value: "file", label: fileName, dot: dotOf(opened.settings), meta: "The ui.css you opened" }] : []),
                  ...saved.map((t) => ({ value: savedAs(t.id), label: t.settings.name || "My theme", dot: dotOf(t.settings), meta: "Saved in Theme Builder" })),
                ]}
                actions={[
                  { label: opened ? "Open another ui.css…" : "Open a ui.css…", icon: <Upload aria-hidden="true" />, onSelect: () => picker.current!.click() },
                  ...(opened ? [{ label: `Stop using ${fileName}`, icon: <X aria-hidden="true" />, onSelect: closeFile }] : []),
                ]}
              />
            ) : (
              <Button variant="outline" className="cl-open h-9" onClick={() => picker.current!.click()}>
                <Upload aria-hidden="true" /> Open your ui.css
              </Button>
            )}
            <input
              ref={picker}
              type="file"
              accept=".css,text/css"
              hidden
              aria-label="Open a ui.css file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void openFile(file);
              }}
            />
          </div>
          {problem && (
            <p role="alert" className="cl-problem">
              {problem}
            </p>
          )}
        </div>
        {rows(mine, "theme")}
      </section>
      <section aria-labelledby="colours">
        <div className="cl-group">
          <h2 id="colours">Colours</h2>
          <p>{colours.length} colours for any project, with or without ui.css.</p>
        </div>
        {rows(colours, "library")}
      </section>
      <section aria-labelledby="greys">
        <div className="cl-group">
          <h2 id="greys">Greys</h2>
          <p>For words, lines and backgrounds.</p>
        </div>
        {rows(greys, "library")}
      </section>
      <p role="status" className={done?.ok === false ? "cl-said" : "sr-only"}>
        {said}
      </p>
    </div>
  );
}
