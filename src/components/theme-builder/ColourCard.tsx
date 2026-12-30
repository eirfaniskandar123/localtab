"use client";

import { Check as CheckIcon, ChevronDown, Copy, Plus, Star, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ColourField, type Swatch } from "@/components/ui/colour-picker";
import { SelectMenu } from "@/components/ui/select-menu";
import { useCopy } from "@/components/ui-library/Code";
import { type Check, darkerShade, readability } from "@/lib/ui-theme/builder";
import { textShade, themeSurfaces } from "@/lib/ui-theme/css";
import { freeName, hueName, isHueName } from "@/lib/ui-theme/from-palette";
import { buildScale } from "@/lib/ui-theme/scale";
import { DEFAULT_UI, GRADIENT_ANGLES, MAX_EXTRA_COLORS, SHADES, type UiColor, type UiSettings, colorHex, colorNameProblem, colorNames, makeMain, renameColour, withColor } from "@/lib/ui-theme/settings";
import { Example } from "./Example";
import { nameOf } from "./names";
import { Cell, Cells, Choose, Step, Strip } from "./parts";
import type { Builder } from "./useBuilder";
import { useHold, useShown } from "./view";

type Shade = (typeof SHADES)[number];

const NOTES: Record<UiColor, string> = {
  primary: "Main buttons and links",
  secondary: "Quieter buttons",
  success: "Done and good news",
  warning: "Heads up",
  danger: "Errors and delete",
  info: "Neutral notes",
};
const GREYS = [["gray", "Plain"], ["cool", "Cool"], ["warm", "Warm"], ["brand", "Tinted"]] as const;
const DARK_MODES = {
  attribute: ["Bootstrap's switch", 'Components turn dark inside data-bs-theme="dark", the switch Bootstrap uses.'],
  device: ["Also the device", 'Also dark when the device is set to dark, unless the page says data-bs-theme="light".'],
  off: ["Off", "Components always stay light."],
} as const;
const ARROWS: Record<number, string> = { 0: "↑", 45: "↗", 90: "→", 135: "↘", 180: "↓", 225: "↙", 270: "←", 315: "↖" };
const ADD_POOL = ["#db2777", "#0d9488", "#ca8a04", "#9333ea", "#2563eb", "#65a30d", "#ea580c"];

/** A colour by name ("primary", "primary-800") as a hex code. */
function hexOfRef(s: UiSettings, ref: string): string {
  const name = colorNames(s).find((n) => ref === n || (ref.startsWith(`${n}-`) && SHADES.includes(Number(ref.slice(n.length + 1)) as Shade)));
  if (!name) return "#000000";
  const shade = ref.slice(name.length + 1);
  return shade ? buildScale(colorHex(s, name)).shades[Number(shade) as Shade] : colorHex(s, name);
}

/** The theme's own colours, offered as swatches in every colour picker of the step. */
const themeSwatches = (s: UiSettings): Swatch[] => colorNames(s).map((c) => ({ name: c, hex: colorHex(s, c) }));

/** One line about readability: green when it reads well, red with a fix when it doesn't. */
function ReadLine({ c, onFix }: { c: Check; onFix?: () => void }) {
  const ok = c.ratio >= 4.5;
  const what = c.label.startsWith("Text on") ? `${c.fg === "#ffffff" ? "White" : "Dark"} text on this colour` : c.label === "Grey helper text" ? "Grey helper text on the page" : "Links in this colour on the page";
  return (
    <li data-hard={ok ? undefined : ""}>
      {ok ? <CheckIcon aria-hidden="true" /> : <X aria-hidden="true" />}
      <span>
        {what} {what.startsWith("Links") ? "are" : "is"} {ok ? "easy" : "hard"} to read ({c.ratio.toFixed(1)} to 1).
      </span>
      {!ok && onFix && (
        <button type="button" onClick={onFix}>
          Use a darker shade
        </button>
      )}
    </li>
  );
}
const ReadList = ({ checks, onFix }: { checks: Check[]; onFix: (c: Check) => (() => void) | undefined }) =>
  checks.length > 0 && (
    <ul className="tb-read" aria-label="Can people read it?">
      {checks.map((c) => (
        <ReadLine key={c.label} c={c} onFix={onFix(c)} />
      ))}
    </ul>
  );

/** The name of a colour of your own. A name that can't be used yet stays as you type it. */
function ExtraName({ index, b, focus }: { index: number; b: Builder; /** It was just added: start with its name. */ focus: boolean }) {
  const list = b.settings.extraColors;
  const c = list[index];
  const [draft, setDraft] = useState<string | null>(null);
  const { setColour } = useShown();
  const others = list.filter((_, j) => j !== index).map((x) => x.name);
  const problem = draft !== null ? colorNameProblem(draft, others) : null;
  return (
    <label className="tb-name">
      <span>Name</span>
      <input
        autoFocus={focus}
        value={draft ?? c.name}
        aria-label="Name of this colour"
        aria-invalid={!!problem}
        aria-describedby={problem ? "extra-colour-problem" : undefined}
        spellCheck={false}
        autoComplete="off"
        onChange={(e) => {
          const v = e.target.value.toLowerCase().replace(/\s+/g, "-");
          if (colorNameProblem(v, others)) setDraft(v);
          else {
            setDraft(null);
            b.update(renameColour(b.settings, c.name, v));
            setColour(v);
          }
        }}
        onBlur={() => setDraft(null)}
      />
      {problem && (
        <small id="extra-colour-problem" role="alert">
          {problem} Until then it stays “{c.name}”.
        </small>
      )}
    </label>
  );
}

/** What a shade is for, in one line. */
function saysOf(name: string, shade: Shade, anchor: Shade, words: boolean): string {
  if (shade === anchor) return `This is the colour you chose. ui-btn-${name} is exactly this one.`;
  if (words) return "Soft and outline buttons, badges and coloured text use this one for their words, so they are easy to read.";
  return `Made from your colour. ${shade < anchor ? "Lighter" : "Darker"} than what you chose.`;
}

/** One colour: change it here, and see all its shades. Open it for the codes. */
function ColourRow({ b, id, name, checks, ground, open, added, onOpen }: { b: Builder; id: string; name: string; checks: Check[]; ground: string; open: boolean; added: boolean; onOpen: (open: boolean, el: HTMLElement) => void }) {
  const s = b.settings;
  const { setAt, setColour } = useShown();
  const { copied, copy } = useCopy();
  const hex = colorHex(s, name);
  const scale = useMemo(() => buildScale(hex), [hex]);
  const [picked, setPicked] = useState<Shade | null>(null);
  const shade = picked ?? scale.anchor;
  const extra = id.startsWith("x:") ? Number(id.slice(2)) : null;
  const usual = extra === null ? DEFAULT_UI.colors[name as UiColor] : hex;
  const set = (h: string) => b.update(withColor(s, name, h));
  const touch = () => {
    setAt(id);
    setColour(name);
  };
  return (
    <li className="tb-colour" data-open={open ? "" : undefined} onPointerDown={touch} onFocus={touch}>
      <div className="tb-colour-row">
        <h3>
          {nameOf(name)}
          <small>{extra === null ? NOTES[name as UiColor] : "Your own colour"}</small>
        </h3>
        <ColourField value={hex} onChange={set} label={`${nameOf(name)} colour`} swatches={themeSwatches(s)} />
        <Strip
          label={`${nameOf(name)} shades`}
          name={name}
          scale={scale}
          value={open ? String(shade) : undefined}
          onPick={(sh) => {
            setPicked(sh);
            if (!open) onOpen(true, document.activeElement as HTMLElement);
          }}
        />
        <button type="button" id={`colour-${id}`} className="tb-open" aria-expanded={open} aria-label={`${nameOf(name)}: codes and more`} onClick={(e) => onOpen(!open, e.currentTarget)}>
          <ChevronDown aria-hidden="true" />
        </button>
      </div>
      <ReadList checks={open ? checks : checks.filter((c) => c.ratio < 4.5)} onFix={() => () => set(darkerShade(hex))} />
      {open && (
        <div className="tb-fold">
          <div role="region" aria-label={nameOf(name)}>
            <div className="tb-codes">
              <p>
                <b>
                  {name}-{shade}
                </b>{" "}
                {saysOf(name, shade, scale.anchor, scale.shades[shade] === textShade(scale, ground, "light"))}
              </p>
              <ul aria-label="Copy">
                {[scale.shades[shade], `ui-btn-${name}${shade === scale.anchor ? "" : `-${shade}`}`, `ui-bg-${name}-${shade}`, `ui-text-${name}-${shade}`].map((code) => (
                  <li key={code}>
                    <button type="button" aria-label={`Copy ${code}`} onClick={() => copy(code, code)}>
                      <code>{code}</code>
                      {copied === code ? <CheckIcon aria-hidden="true" /> : <Copy aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {extra !== null ? (
              <div className="tb-own">
                <ExtraName index={extra} b={b} focus={added} />
                <button
                  type="button"
                  onClick={(e) => {
                    // Swap with the main colour. A name made from the colour's hue follows the new colour.
                    const c = s.extraColors[extra];
                    const others = s.extraColors.filter((_, j) => j !== extra).map((x) => x.name);
                    b.update(makeMain(s, c.name, isHueName(c.name, c.hex) ? freeName(hueName(s.colors.primary), others) : c.name));
                    onOpen(false, e.currentTarget);
                  }}
                >
                  <Star aria-hidden="true" /> Make this the main colour
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    onOpen(false, e.currentTarget);
                    b.update({ extraColors: s.extraColors.filter((_, j) => j !== extra) });
                  }}
                >
                  Remove this colour
                </button>
              </div>
            ) : (
              hex.toLowerCase() !== usual.toLowerCase() && (
                <div className="tb-own">
                  <button type="button" onClick={() => set(usual)}>
                    Back to default
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </li>
  );
}

const PAGE = `<div style="padding:20px;height:100%;background:var(--ui-surface)"><div class="ui-card"><h3 class="ui-card-title">Order #1042</h3><p class="ui-card-text" style="margin-bottom:12px">3 items, RM 248.00</p><input class="ui-input" value="Aisyah Rahman" aria-label="Name"></div></div>`;
const BOTH = `<div style="display:grid;gap:12px;align-content:center;justify-items:start;padding:20px;height:100%"><span class="ui-badge ui-badge-success">Paid</span><b style="font-weight:600">Order #1042</b><button type="button" class="ui-btn ui-btn-sm">Save</button></div>`;

/** The greys, with the two readability checks that depend on them. */
function Greys({ b, checks }: { b: Builder; checks: Check[] }) {
  const s = b.settings;
  return (
    <Cell id="greys" title="Greys" note="Backgrounds, borders and helper text." live={<Example html={PAGE} />}>
      <div role="group" aria-label="Greys" className="tb-greys">
        {GREYS.map(([k, name]) => {
          const l = themeSurfaces({ ...s, neutral: k }).light;
          return (
            <button key={k} type="button" aria-pressed={s.neutral === k} onClick={() => b.update({ neutral: k })}>
              <span aria-hidden="true">
                {[l.surface, l.border, l.strong, l.muted].map((c, i) => (
                  <i key={i} style={{ background: c }} />
                ))}
              </span>
              {name}
            </button>
          );
        })}
      </div>
      <ReadList checks={checks.filter((c) => c.ratio < 4.5)} onFix={(c) => (c.fix ? () => b.update(withColor(s, c.fix!, darkerShade(colorHex(s, c.fix!)))) : undefined)} />
    </Cell>
  );
}

/** The theme gradient (ui-bg-gradient, ui-text-gradient): from, an optional middle, to, and a direction. */
function Gradient({ b }: { b: Builder }) {
  const s = b.settings;
  const g = s.gradient;
  const groups = colorNames(s).map((n) => ({
    label: nameOf(n),
    items: [{ value: n, label: nameOf(n), dot: colorHex(s, n) }, ...SHADES.map((sh) => ({ value: `${n}-${sh}`, label: `${nameOf(n)} ${sh}`, dot: hexOfRef(s, `${n}-${sh}`) }))],
  }));
  const set = (part: Partial<typeof g>) => b.update({ gradient: { ...g, ...part } });
  const css = `linear-gradient(${g.angle}deg, ${[g.from, g.via, g.to].filter(Boolean).map((r) => hexOfRef(s, r)).join(", ")})`;
  return (
    <Cell
      id="gradient"
      title="Gradient"
      note={
        <>
          For headers, with <code>ui-bg-gradient</code>. For words, <code>ui-text-gradient</code>.
        </>
      }
      span={12}
      side
      live={
        <div className="tb-gradient" style={{ backgroundImage: css }} role="img" aria-label="Your theme gradient">
          Big sale
        </div>
      }
    >
      <div className="tb-from-to">
        <span aria-hidden="true">From</span>
        <SelectMenu label="Gradient from" search="Find a colour" value={g.from} onChange={(from) => set({ from })} groups={groups} className="w-full" />
        <span aria-hidden="true">Middle</span>
        <SelectMenu label="Gradient middle" search="Find a colour" value={g.via || "none"} onChange={(via) => set({ via: via === "none" ? "" : via })} groups={[{ items: [{ value: "none", label: "No middle colour" }] }, ...groups]} className="w-full" />
        <span aria-hidden="true">To</span>
        <SelectMenu label="Gradient to" search="Find a colour" value={g.to} onChange={(to) => set({ to })} groups={groups} className="w-full" />
      </div>
      <Choose label="Gradient direction" value={g.angle} options={GRADIENT_ANGLES.map((a) => [a, ARROWS[a]] as const)} onPick={(angle) => set({ angle })} />
    </Cell>
  );
}

function Dark({ b }: { b: Builder }) {
  const s = b.settings;
  return (
    <Cell
      id="dark"
      title="Dark mode"
      note={DARK_MODES[s.dark][1]}
      live={
        <div className="tb-both" data-off={s.dark === "off" ? "" : undefined}>
          <Example html={BOTH} mode="light" />
          {s.dark === "off" ? <span className="tb-none">No dark mode</span> : <Example html={BOTH} mode="dark" />}
        </div>
      }
    >
      <Choose label="Dark mode" value={s.dark} options={(Object.keys(DARK_MODES) as (keyof typeof DARK_MODES)[]).map((k) => [k, DARK_MODES[k][0]] as const)} onPick={(dark) => b.update({ dark })} />
    </Cell>
  );
}

/** Step 2. Every colour in a row of its own, with all its shades. */
export function ColourCard({ b }: { b: Builder }) {
  const s = b.settings;
  const { setAt, setColour } = useShown();
  const [open, setOpen] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const hold = useHold(open);
  const checks = useMemo(() => readability(s), [s]);
  const ground = useMemo(() => themeSurfaces(s).light.bg, [s]);
  const list = useRef<HTMLUListElement>(null);
  // A colour you just added is at the end of the list.
  useEffect(() => {
    if (added) list.current?.querySelector(`[id="colour-${added}"]`)?.closest("li")?.scrollIntoView({ block: "nearest" });
  }, [added]);

  const add = () => {
    const own = s.extraColors;
    if (own.length >= MAX_EXTRA_COLORS) return;
    let k = 1;
    while (own.some((c) => c.name === `colour-${k}`)) k++;
    const id = `x:${own.length}`;
    b.update({ extraColors: [...own, { name: `colour-${k}`, hex: ADD_POOL.find((h) => !own.some((c) => c.hex === h)) ?? ADD_POOL[0] }] });
    setColour(`colour-${k}`);
    setAt(id);
    setOpen(id);
    setAdded(id);
  };
  const ids: [id: string, name: string][] = colorNames(s).map((n) => {
    const i = s.extraColors.findIndex((c) => c.name === n);
    return [i < 0 ? n : `x:${i}`, n];
  });
  const full = s.extraColors.length >= MAX_EXTRA_COLORS;
  return (
    <Step label="Colour" title="Colours" lead="Change a colour and its shades follow. The dot marks the one you chose.">
      <ul ref={list} className="tb-colours">
        {ids.map(([id, name]) => (
          <ColourRow
            key={id}
            b={b}
            id={id}
            name={name}
            checks={checks.filter((c) => c.fix === name)}
            ground={ground}
            open={open === id}
            added={added === id}
            onOpen={(on, el) => {
              hold(el);
              setOpen(on ? id : null);
              setAdded(null);
            }}
          />
        ))}
      </ul>
      <button type="button" className="tb-add" disabled={full} onClick={add}>
        <Plus aria-hidden="true" /> {full ? `Up to ${MAX_EXTRA_COLORS} colours of your own` : "Add new colour"}
      </button>
      <Cells>
        <Greys b={b} checks={checks.filter((c) => c.label === "Grey helper text" || c.label === "Brand links on the background")} />
        <Dark b={b} />
        <Gradient b={b} />
      </Cells>
    </Step>
  );
}
