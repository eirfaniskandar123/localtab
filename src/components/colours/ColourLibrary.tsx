"use client";

import { Check, Copy } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, memo, type KeyboardEvent, type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Choose } from "@/components/theme-builder/parts";
import { nameOf } from "@/components/theme-builder/names";
import { CODE_KINDS, type CodeKind, codeOf, variablesOf } from "@/lib/colours/codes";
import type { Family } from "@/lib/colours/families";
import { DEFAULT_THEME, readShownTheme, SHOWN_THEME_KEY } from "@/lib/ui-theme/library";
import { buildScale, inkOn } from "@/lib/ui-theme/scale";
import { colorHex, colorNames, SHADES, type UiSettings } from "@/lib/ui-theme/settings";

const KEY = "localtab:colour-code";
const KINDS = CODE_KINDS.map((k) => [k, k.toUpperCase()] as const);

/** The shade whose code is showing. `lift` holds it above a finger, which would cover it. */
interface Now {
  row: string;
  at: number;
  lift: boolean;
}
/** What was copied last, or couldn't be. */
interface Done {
  id: string;
  ok: boolean;
}

const themeFamilies = (s: UiSettings): Family[] => colorNames(s).map((id) => ({ id, name: nameOf(id), shades: buildScale(colorHex(s, id)).shades }));

const Row = memo(function Row({ family, kind, now, done, onNow, onCopy }: { family: Family; kind: CodeKind; now: Now | null; done: Done | null; onNow: (now: Now | null) => void; onCopy: (id: string, text: string) => void }) {
  const { id, name, shades } = family;
  const strip = useRef<HTMLDivElement>(null);
  // Safari's click doesn't say that it came from a finger, so the press before it does.
  const finger = useRef(false);
  // Tab goes to one shade of a row, and the arrow keys to the others.
  const [stop, setStop] = useState(5);
  const at = now?.at ?? null;
  const shade = at === null ? null : SHADES[at];
  const code = shade && codeOf(shades[shade], kind);
  const copied = done?.ok === true && done.id === `${id}-${shade}`;
  const allCopied = done?.ok === true && done.id === id;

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
        <button type="button" onClick={() => onCopy(id, variablesOf(id, shades, kind))} aria-label={`Copy all 11 shades of ${name} as CSS variables`}>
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
            onPointerEnter={(e) => e.pointerType !== "touch" && onNow({ row: id, at: i, lift: false })}
            onFocus={(e) => {
              setStop(i);
              if (e.currentTarget.matches(":focus-visible")) onNow({ row: id, at: i, lift: false });
            }}
            onBlur={() => onNow(null)}
            onClick={(e) => {
              onNow({ row: id, at: i, lift: finger.current && e.detail > 0 });
              onCopy(`${id}-${s}`, codeOf(shades[s], kind));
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
  const [theme, setTheme] = useState(DEFAULT_THEME.settings);
  const timer = useRef(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY) as CodeKind;
      if (CODE_KINDS.includes(saved)) setKind(saved);
      const shown = readShownTheme(sessionStorage.getItem(SHOWN_THEME_KEY));
      if (shown?.on) setTheme(shown.settings);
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
  const copy = useCallback(async (id: string, text: string) => {
    const ok = await navigator.clipboard.writeText(text).then(
      () => true,
      () => false,
    );
    setDone({ id, ok });
    setSaid(ok ? (text.includes("\n") ? `Copied all 11 shades of ${id}.` : `Copied ${text}.`) : "Your browser blocked the copy. Allow the clipboard for this site, then try again.");
    clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => {
        setDone(null);
        setSaid("");
      },
      ok ? 1600 : 6000,
    );
  }, []);

  const mine = useMemo(() => themeFamilies(theme), [theme]);
  const own = theme !== DEFAULT_THEME.settings;
  const rows = (families: Family[]) => (
    <ul>
      {families.map((f) => (
        <Row key={f.id} family={f} kind={kind} now={now?.row === f.id ? now : null} done={done && (done.id === f.id || done.id.startsWith(`${f.id}-`)) ? done : null} onNow={setNow} onCopy={copy} />
      ))}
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
            {own ? "The colours in your ui.css." : "The colours in ui.css until you choose your own."} <Link href="/theme-builder">{own ? "Change them" : "Make your theme"}</Link>
          </p>
        </div>
        {rows(mine)}
      </section>
      <section aria-labelledby="colours">
        <div className="cl-group">
          <h2 id="colours">Colours</h2>
          <p>{colours.length} colours for any project, with or without ui.css.</p>
        </div>
        {rows(colours)}
      </section>
      <section aria-labelledby="greys">
        <div className="cl-group">
          <h2 id="greys">Greys</h2>
          <p>For words, lines and backgrounds.</p>
        </div>
        {rows(greys)}
      </section>
      <p role="status" className={done?.ok === false ? "cl-said" : "sr-only"}>
        {said}
      </p>
    </div>
  );
}
