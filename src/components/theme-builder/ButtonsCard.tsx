"use client";

import { Ban, Check, MousePointer2, Pointer, RectangleHorizontal, Scan, Type } from "lucide-react";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { ColourField } from "@/components/ui/colour-picker";
import { Switch } from "@/components/ui/switch";
import { partHex, textShade, themeSurfaces } from "@/lib/ui-theme/css";
import { buildScale, contrast, inkOn, type Scale } from "@/lib/ui-theme/scale";
import { SHADES, colorHex, colorNames, type ButtonColours } from "@/lib/ui-theme/settings";
import { Chip } from "./card/Chip";
import { ChipGroup } from "./card/ChipGroup";
import { Section } from "./card/Parts";
import { ThemeCard, type CardDetails } from "./card/ThemeCard";
import { Hint, Seg } from "./controls";
import { nameOf } from "./names";
import type { Builder } from "./useBuilder";
import { useSetting } from "./view";

type Part = keyof ButtonColours;

/** One of the colour's own shades, any other code, or what ui.css works out. */
function ShadePick({ label, scale, value, auto, onChange }: { label: string; scale: Scale; value: string | undefined; /** Shown in the code box until you choose. */ auto: string; onChange: (v: string | undefined) => void }) {
  return (
    <div role="group" aria-label={label} className="tb-pickshade">
      <button type="button" aria-pressed={!value} onClick={() => onChange(undefined)}>
        Automatic
      </button>
      <div>
        {SHADES.map((sh) => (
          <button key={sh} type="button" aria-label={String(sh)} title={`${sh} ${scale.shades[sh]}`} aria-pressed={value === String(sh)} onClick={() => onChange(String(sh))} style={{ "--shade": scale.shades[sh], "--on": inkOn(scale.shades[sh]) } as CSSProperties}>
            {sh}
          </button>
        ))}
      </div>
      <ColourField label={`${label} of your own`} value={value ? partHex(value, scale) : auto} onChange={onChange} />
    </div>
  );
}

const INKS: [string, string][] = [["auto", "Automatic"], ["#ffffff", "White"], ["#111827", "Dark"]];
/** The words on a filled button. */
function WordsPick({ label, value, on, auto, scale, onChange }: { label: string; value: string | undefined; /** The background they stand on, when it is known. */ on: string | null; /** What automatic gives. */ auto: string; scale: Scale; onChange: (v: string | undefined) => void }) {
  const ink = value ? partHex(value, scale) : auto;
  const ratio = on && value ? contrast(ink, on) : null;
  return (
    <>
      <div className="tb-words">
        <Seg label={label} value={value ?? "auto"} options={INKS} onChange={(v) => onChange(v === "auto" ? undefined : v)} />
        <ColourField label={`${label} of your own`} value={ink} onChange={onChange} />
      </div>
      {ratio !== null && ratio < 4.5 && (
        <p role="status" className="tb-hard">
          These words are hard to read on this colour ({ratio.toFixed(1)} to 1). Aim for 4.5 or more.
        </p>
      )}
    </>
  );
}

/** Step 3. How buttons look in each state: for one colour at a time, and for all of them. */
export function ButtonsCard({ b }: { b: Builder }) {
  const s = b.settings;
  const { open: sel, setOpen, colour, setColour } = useSetting();
  const names = colorNames(s);
  const c = names.includes(colour) ? colour : "primary";
  const hex = colorHex(s, c);
  const scale = useMemo(() => buildScale(hex), [hex]);
  const mine: ButtonColours = s.buttons[c] ?? {};
  const toggle = (k: string) => setOpen(sel === k ? null : k);
  const set = (part: Part, v: string | undefined) => {
    const next = { ...mine };
    if (v === undefined) delete next[part];
    else next[part] = v;
    b.update({ buttons: { ...s.buttons, [c]: next } });
  };
  const name = nameOf(c);
  const says = (part: Part) => {
    const v = mine[part];
    return v && (v.startsWith("#") ? v : `${c}-${v}`);
  };
  const bg = (part: Part) => (mine[part] ? partHex(mine[part], scale) : null);
  /** The background and the words of one state. Without a choice, ui.css works them out. */
  const state = (part: "hover" | "press" | "selected", words: "hoverText" | "pressText" | "selectedText", title: string) => (
    <>
      <Section title={`${name} background`}>
        <ShadePick label={`${title} background`} scale={scale} value={mine[part]} auto={hex} onChange={(v) => set(part, v)} />
      </Section>
      <Section title="Words on it">
        <WordsPick label={`${title} words`} scale={scale} value={mine[words]} on={bg(part)} auto={bg(part) ? inkOn(bg(part)!) : mine.text ? partHex(mine.text, scale) : inkOn(hex)} onChange={(v) => set(words, v)} />
      </Section>
    </>
  );
  const all = (title: string, body: ReactNode, note: string) => (
    <Section title={title}>
      {body}
      <Hint>{note}</Hint>
    </Section>
  );

  let details: CardDetails | null = null;
  if (sel === "normal") {
    details = {
      key: sel,
      title: "Normal",
      sub: `ui-btn-${c} is exactly the colour you chose, ${hex}. Change it in the Colour step.`,
      body: (
        <Section title={`Words on ${name}`}>
          <WordsPick label="Button words" scale={scale} value={mine.text} on={hex} auto={inkOn(hex)} onChange={(v) => set("text", v)} />
        </Section>
      ),
    };
  } else if (sel === "hover") {
    details = {
      key: sel,
      title: "Hover",
      sub: "Under the mouse.",
      body: (
        <>
          {state("hover", "hoverText", "Hover")}
          {all("How strong, for every colour", <Seg label="Hover" value={s.hover} options={[["subtle", "Subtle"], ["medium", "Medium"], ["strong", "Strong"]]} onChange={(hover) => b.update({ hover })} />, "For backgrounds that are automatic.")}
        </>
      ),
    };
  } else if (sel === "press") {
    details = {
      key: sel,
      title: "Pressed",
      sub: "While it is held down.",
      body: (
        <>
          {state("press", "pressText", "Pressed")}
          {all("Movement, for every colour", <Seg label="Pressed" value={s.press} options={[["none", "None"], ["slight", "Slight"], ["deep", "Deep"]]} onChange={(press) => b.update({ press })} />, "How far a button goes in.")}
        </>
      ),
    };
  } else if (sel === "selected") {
    details = {
      key: sel,
      title: "Selected",
      sub: 'A button that stays chosen, like a filter. Give it aria-pressed="true".',
      body: state("selected", "selectedText", "Selected"),
    };
  } else if (sel === "quiet") {
    details = {
      key: sel,
      title: "Soft, outline and ghost",
      sub: "The words of buttons without a filled background. Dark mode takes the matching light shade.",
      body: (
        <Section title={`${name} words`}>
          <ShadePick label="Quiet words" scale={scale} value={mine.quiet} auto={textShade(scale, themeSurfaces(s).light.bg, "light")} onChange={(v) => set("quiet", v)} />
        </Section>
      ),
    };
  } else if (sel === "focus") {
    details = {
      key: sel,
      title: "Focus ring",
      sub: "The outline that shows for keyboard users only. It is the same for every colour.",
      body: (
        <>
          <Section title="Width">
            <Seg label="Ring width" value={s.ring.width} options={[[1, "1px"], [2, "2px"], [3, "3px"], [4, "4px"]]} onChange={(width) => b.update({ ring: { ...s.ring, width } })} />
          </Section>
          <Section title="Colour">
            <Seg label="Ring colour" value={s.ring.color} options={[["brand", "Primary"], ["match", "Button's"], ["text", "Text"]]} onChange={(color) => b.update({ ring: { ...s.ring, color } })} />
          </Section>
          <Section title="Gap">
            <Seg label="Ring gap" value={s.ring.gap} options={[[0, "None"], [2, "2px"], [4, "4px"]]} onChange={(gap) => b.update({ ring: { ...s.ring, gap } })} />
          </Section>
        </>
      ),
    };
  } else if (sel === "disabled") {
    details = {
      key: sel,
      title: "Disabled",
      sub: "How faded a switched-off control looks. It is the same for every colour.",
      body: <Seg label="Disabled" value={s.disabled} options={[[40, "Very faded"], [55, "Faded"], [70, "A little"]]} onChange={(disabled) => b.update({ disabled })} />,
    };
  }

  const swatch = (part: Part) => bg(part) ?? undefined;
  const changed = Object.keys(mine).length > 0;
  return (
    <ThemeCard
      label="Buttons"
      lead="Pick a colour, then a state. You see all of them above."
      details={details}
      onClose={() => setOpen(null)}
      before={
        <div role="group" aria-label="Button colours" className="tb-colours">
          {names.map((n) => (
            <button key={n} type="button" aria-pressed={n === c} onClick={() => setColour(n)}>
              <i style={{ background: colorHex(s, n), color: inkOn(colorHex(s, n)) }}>{n === c && <Check aria-hidden="true" />}</i>
              {nameOf(n)}
            </button>
          ))}
        </div>
      }
      after={
        <div className="tb-extra">
          {changed && (
            <p>
              {name} has button colours of its own.{" "}
              <button type="button" onClick={() => b.update({ buttons: Object.fromEntries(Object.entries(s.buttons).filter(([n]) => n !== c)) })}>
                Make them automatic
              </button>
            </p>
          )}
          <label htmlFor="tb-bootstrap" className="tb-small">
            <span>
              <b>Use my colours on Bootstrap&apos;s own buttons too</b>
              <small>
                <code>btn btn-success</code> is Bootstrap&apos;s green until you turn this on. Then btn-success, bg-success, text-success and alert-success take your colours, on every page with this file.
              </small>
            </span>
            <Switch id="tb-bootstrap" checked={s.bootstrap} onCheckedChange={(bootstrap) => b.update({ bootstrap })} />
          </label>
        </div>
      }
    >
      <ChipGroup title="This colour">
        <Chip id="normal" label="Normal" value={hex} dot={hex} selected={sel === "normal"} onClick={() => toggle("normal")} />
        <Chip id="hover" label="Hover" value={says("hover")} dot={swatch("hover")} lead={<MousePointer2 />} selected={sel === "hover"} onClick={() => toggle("hover")} />
        <Chip id="press" label="Pressed" value={says("press")} dot={swatch("press")} lead={<Pointer />} selected={sel === "press"} onClick={() => toggle("press")} />
        <Chip id="selected" label="Selected" value={says("selected")} dot={swatch("selected")} lead={<RectangleHorizontal />} selected={sel === "selected"} onClick={() => toggle("selected")} />
        <Chip id="quiet" label="Soft and outline" value={says("quiet")} dot={swatch("quiet")} lead={<Type />} selected={sel === "quiet"} onClick={() => toggle("quiet")} />
      </ChipGroup>
      <ChipGroup title="Every colour">
        <Chip id="focus" label="Focus ring" value={`${s.ring.width}px`} lead={<Scan />} selected={sel === "focus"} onClick={() => toggle("focus")} />
        <Chip id="disabled" label="Disabled" value={`${s.disabled}%`} lead={<Ban />} selected={sel === "disabled"} onClick={() => toggle("disabled")} />
      </ChipGroup>
    </ThemeCard>
  );
}
