"use client";

import { Layers2, MonitorSmartphone, Shapes, Square, SquareRoundCorner, UnfoldVertical } from "lucide-react";
import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { BREAKPOINTS, BREAKPOINT_NAMES, LOOKS, withLook, type Breakpoints, type LookId, type UiSettings } from "@/lib/ui-theme/settings";
import { Chip } from "./card/Chip";
import { ChipGroup } from "./card/ChipGroup";
import { Choice, Section } from "./card/Parts";
import { ThemeCard, type CardDetails } from "./card/ThemeCard";
import { Hint } from "./controls";
import type { Builder } from "./useBuilder";
import { useSetting } from "./view";

const LOOK_NOTE: Record<LookId, string> = {
  classic: "Square-ish, plain lines",
  modern: "Light corners and a soft shadow",
  soft: "Round and airy, no borders",
  bold: "Thick borders, hard shadows",
};
const BORDERS: [number, string, string][] = [[0, "None", "Cards and fields have no outline"], [1, "Thin", "A fine 1px line"], [2, "Thick", "A strong 2px line"], [3, "Heavy", "A very strong 3px line"]];
const SHADOWS: [UiSettings["shadow"], string, string][] = [["none", "None", "Flat"], ["subtle", "Subtle", "A hint of depth"], ["raised", "Raised", "Cards lift off the page"], ["offset", "Offset", "Hard, graphic shadows"]];
const SPACING: [UiSettings["density"], string, string][] = [["compact", "Compact", "Tighter padding, fits more"], ["comfy", "Comfortable", "Bootstrap's spacing"], ["roomy", "Roomy", "More air"]];

/** The sample box for a look: its corners, border and shadow. */
function LookDemo({ id }: { id: LookId }) {
  return (
    <span className="grid h-14 w-[84px] shrink-0 place-items-center rounded-lg bg-surface text-foreground" aria-hidden="true">
      <i className="block h-8 w-14 bg-card" style={{ borderRadius: LOOKS[id].radius, border: id === "soft" ? 0 : `${LOOKS[id].border > 1 ? 2 : 1}px solid ${id === "bold" ? "currentColor" : "var(--muted-foreground)"}`, boxShadow: id === "bold" ? "4px 4px 0 currentColor" : id === "soft" ? "0 6px 14px -4px rgb(0 0 0 / 0.35)" : id === "modern" ? "0 2px 5px -1px rgb(0 0 0 / 0.2)" : undefined }} />
    </span>
  );
}

/** The screen widths where md:/lg: classes switch on. */
function Breakpoints_({ b }: { b: Builder }) {
  const s = b.settings;
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const commit = (next: Record<string, string>) => {
    const vals = BREAKPOINT_NAMES.map((k) => Number(next[k] ?? s.breakpoints[k]));
    const ok = vals.every((v, i) => Number.isInteger(v) && v >= 200 && v <= 4000 && (i === 0 || v > vals[i - 1]));
    if (!ok) return setProblem("Each width must be a whole number from 200 to 4000, wider than the one before.");
    setProblem("");
    b.update({ breakpointPreset: "custom", breakpoints: Object.fromEntries(BREAKPOINT_NAMES.map((k, i) => [k, vals[i]])) as Breakpoints });
  };
  const custom = s.breakpointPreset === "custom";
  return (
    <>
      <div role="group" aria-label="Screen sizes" className="flex flex-col gap-2">
        <Choice
          selected={!custom}
          onClick={() => {
            setDraft({});
            setProblem("");
            b.update({ breakpointPreset: "bootstrap", breakpoints: { ...BREAKPOINTS.bootstrap } });
          }}
          title="Bootstrap's"
          desc="sm 576 · md 768 · lg 992 · xl 1200 · xxl 1400"
        />
        <Choice selected={custom} onClick={() => b.update({ breakpointPreset: "custom", breakpoints: s.breakpoints })} title="Custom" desc="Set your own widths" />
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {BREAKPOINT_NAMES.map((k) => (
          <label key={k} className="flex flex-col gap-1 font-mono text-xs font-semibold">
            {k}
            <input
              inputMode="numeric"
              aria-label={`${k} width in pixels`}
              disabled={!custom}
              value={draft[k] ?? String(s.breakpoints[k])}
              onChange={(e) => {
                const next = { ...draft, [k]: e.target.value };
                setDraft(next);
                commit(next);
              }}
              className="h-8 w-full min-w-0 rounded-md border border-border bg-card px-1.5 text-[12.5px] font-normal disabled:text-muted-foreground"
            />
          </label>
        ))}
      </div>
      {problem && (
        <p role="alert" className="text-xs text-destructive">
          {problem}
        </p>
      )}
      <Hint>
        A class like <code>md:ui-btn-lg</code> switches on at the <b>md</b> width and wider. Keep Bootstrap&apos;s widths so components change at the same widths as your grid, unless your template changed them.
      </Hint>
    </>
  );
}

/** Step 5. The shape of components, one row for each part of it. */
export function ShapeCard({ b }: { b: Builder }) {
  const s = b.settings;
  const { open: sel, setOpen: setSel } = useSetting();
  const toggle = (k: string) => setSel(sel === k ? null : k);
  const L = LOOKS[s.look];
  const sample = { borderRadius: s.radius };
  const list = <T extends string | number>(label: string, value: T, rows: [T, string, string][], set: (v: T) => void) => (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      {rows.map(([v, t, d]) => (
        <Choice key={String(v)} selected={value === v} onClick={() => set(v)} title={t} desc={d} />
      ))}
    </div>
  );

  let details: CardDetails | null = null;
  if (sel === "style") {
    details = {
      key: sel,
      title: "Style",
      sub: "Sets corners, borders, shadows and spacing together.",
      body: (
        <>
          <div role="group" aria-label="Style" className="flex flex-col gap-2">
            {(Object.keys(LOOKS) as LookId[]).map((id) => (
              <Choice key={id} selected={s.look === id} onClick={() => b.replace(withLook(s, id))} lead={<LookDemo id={id} />} title={LOOKS[id].label} desc={LOOK_NOTE[id]} />
            ))}
          </div>
        </>
      ),
    };
  } else if (sel === "corners") {
    details = {
      key: sel,
      title: "Corners",
      sub: "How round buttons, inputs and cards are.",
      body: (
        <>
          <Section title={`${s.radius}px`}>
            <Slider min={0} max={24} value={[s.radius]} onValueChange={([radius]) => b.update({ radius })} aria-label="Corner size in pixels" />
          </Section>
          <div className="flex gap-2.5">
            <span className="bg-primary px-[18px] py-2 text-sm font-semibold text-primary-foreground" style={sample}>
              Button
            </span>
            <span className="border border-border bg-card px-[18px] py-2 text-sm" style={sample}>
              Input
            </span>
          </div>
        </>
      ),
    };
  } else if (sel === "borders") details = { key: sel, title: "Borders", sub: "The outline of cards, fields and buttons.", body: list("Borders", s.border, BORDERS, (border) => b.update({ border })) };
  else if (sel === "shadows") details = { key: sel, title: "Shadows", sub: "How much cards and menus lift off the page.", body: list("Shadows", s.shadow, SHADOWS, (shadow) => b.update({ shadow })) };
  else if (sel === "spacing") details = { key: sel, title: "Spacing", sub: "How much room there is inside components.", body: list("Spacing", s.density, SPACING, (density) => b.update({ density })) };
  else if (sel === "screens") details = { key: sel, title: "Screen sizes", sub: "The widths where classes like md:ui-btn-lg switch on.", body: <Breakpoints_ b={b} /> };

  const changed = s.radius !== L.radius || s.border !== L.border || s.shadow !== L.shadow || s.density !== L.density;
  return (
    <ThemeCard label="Shape" lead="Pick a style, then change any part of it." details={details} onClose={() => setSel(null)}>
      <ChipGroup title="Everything at once" note={changed ? `Based on ${L.label}, with your changes.` : undefined}>
        <Chip id="style" label="Style" value={L.label} lead={<Shapes />} selected={sel === "style"} onClick={() => toggle("style")} />
      </ChipGroup>
      <ChipGroup title="One by one">
        <Chip id="corners" label="Corners" value={`${s.radius}px`} lead={<SquareRoundCorner />} selected={sel === "corners"} onClick={() => toggle("corners")} />
        <Chip id="borders" label="Borders" value={BORDERS.find((x) => x[0] === s.border)?.[1]} lead={<Square />} selected={sel === "borders"} onClick={() => toggle("borders")} />
        <Chip id="shadows" label="Shadows" value={SHADOWS.find((x) => x[0] === s.shadow)?.[1]} lead={<Layers2 />} selected={sel === "shadows"} onClick={() => toggle("shadows")} />
        <Chip id="spacing" label="Spacing" value={SPACING.find((x) => x[0] === s.density)?.[1]} lead={<UnfoldVertical />} selected={sel === "spacing"} onClick={() => toggle("spacing")} />
      </ChipGroup>
      <ChipGroup title="Screens">
        <Chip id="screens" label="Screen sizes" value={s.breakpointPreset === "custom" ? "Custom" : "Bootstrap's"} lead={<MonitorSmartphone />} selected={sel === "screens"} onClick={() => toggle("screens")} />
      </ChipGroup>
    </ThemeCard>
  );
}

