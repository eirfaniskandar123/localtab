"use client";

import { type CSSProperties, useMemo, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { BREAKPOINTS, BREAKPOINT_NAMES, type Breakpoints, LOOKS, type LookId, type UiSettings, withLook } from "@/lib/ui-theme/settings";
import { Example } from "./Example";
import { Cell, Cells, Choose, Step } from "./parts";
import type { Builder } from "./useBuilder";
import { useSheet, useShown } from "./view";

const LOOK_NOTE: Record<LookId, string> = {
  classic: "Square-ish, plain lines",
  modern: "Light corners, a soft shadow",
  soft: "Round and airy, no borders",
  bold: "Thick borders, hard shadows",
};
const BORDERS = [[0, "None"], [1, "Thin"], [2, "Thick"], [3, "Heavy"]] as const;
const SHADOWS = [["none", "None"], ["subtle", "Subtle"], ["raised", "Raised"], ["offset", "Offset"]] as const;
const SPACING = [["compact", "Compact"], ["comfy", "Comfortable"], ["roomy", "Roomy"]] as const;

const on = (html: string) => `<div style="display:grid;align-content:center;justify-content:stretch;gap:12px;padding:22px;height:100%;background:var(--ui-surface)">${html}</div>`;
const SAVE = '<button type="button" class="ui-btn">Save</button>';
const FIELD = '<input class="ui-input" value="Aisyah Rahman" aria-label="Name" style="flex:1;min-width:0">';
const SMALL = on(`<div class="ui-card" style="padding:14px"><h3 class="ui-card-title" style="margin-bottom:10px">Order</h3><div style="display:flex">${SAVE}</div></div>`);
const CARD = on(`<div class="ui-card"><div style="display:flex;gap:10px;align-items:center;justify-content:space-between;margin-bottom:12px"><h3 class="ui-card-title">Order #1042</h3><span class="ui-badge ui-badge-success">Paid</span></div><div style="display:flex;gap:8px">${FIELD}${SAVE}</div></div>`);
const TWO = on(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px"><div class="ui-card"><h3 class="ui-card-title">Today</h3><p class="ui-card-text">12 orders</p></div><div class="ui-card"><h3 class="ui-card-title">This week</h3><p class="ui-card-text">86 orders</p></div></div>`);

const LINES = on(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:center"><div class="ui-card"><h3 class="ui-card-title">Order #1042</h3><p class="ui-card-text">3 items, RM 248.00</p></div><div style="display:grid;gap:10px">${FIELD}<button type="button" class="ui-btn ui-btn-outline">Cancel</button></div></div>`);
const FORM = on(`<div class="ui-card"><label class="ui-label">Customer name</label><div style="display:flex;gap:8px">${FIELD}${SAVE}</div><p class="ui-help">As it is on the order.</p></div>`);

/** One of the four styles, drawn in your own colours. */
function Look({ id, b, shown }: { id: LookId; b: Builder; shown: UiSettings }) {
  const s = useMemo(() => withLook(shown, id), [shown, id]);
  const sheet = useSheet(s);
  return (
    <button type="button" aria-pressed={b.settings.look === id} onClick={() => b.replace(withLook(b.settings, id))}>
      <Example html={SMALL} sheet={sheet} />
      <b>{LOOKS[id].label}</b>
      <small>{LOOK_NOTE[id]}</small>
    </button>
  );
}

/** The screen widths where sm: to xxl: classes switch on. */
function Screens({ b }: { b: Builder }) {
  const s = b.settings;
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const custom = s.breakpointPreset === "custom";
  const commit = (next: Record<string, string>) => {
    const vals = BREAKPOINT_NAMES.map((k) => Number(next[k] ?? s.breakpoints[k]));
    const ok = vals.every((v, i) => Number.isInteger(v) && v >= 200 && v <= 4000 && (i === 0 || v > vals[i - 1]));
    if (!ok) return setProblem("Each width must be a whole number from 200 to 4000, wider than the one before.");
    setProblem("");
    b.update({ breakpointPreset: "custom", breakpoints: Object.fromEntries(BREAKPOINT_NAMES.map((k, i) => [k, vals[i]])) as Breakpoints });
  };
  const widest = s.breakpoints.xxl * 1.16;
  return (
    <Cell
      id="screens"
      title="Screen sizes"
      span={12}
      note={
        <>
          A class like <code>md:ui-btn-lg</code> switches on at the md width and wider. Keep Bootstrap&apos;s widths, unless your template changed them.
        </>
      }
    >
      <Choose
        label="Screen sizes"
        value={custom ? "custom" : "bootstrap"}
        options={[["bootstrap", "Bootstrap's"], ["custom", "Custom"]]}
        onPick={(v) => {
          setDraft({});
          setProblem("");
          b.update(v === "custom" ? { breakpointPreset: "custom", breakpoints: s.breakpoints } : { breakpointPreset: "bootstrap", breakpoints: { ...BREAKPOINTS.bootstrap } });
        }}
      />
      <div className="tb-ruler" aria-hidden="true">
        {BREAKPOINT_NAMES.map((k) => (
          <i key={k} style={{ "--x": `${(s.breakpoints[k] / widest) * 100}%` } as CSSProperties} />
        ))}
      </div>
      <div className="tb-widths">
        {BREAKPOINT_NAMES.map((k) => (
          <label key={k}>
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
            />
          </label>
        ))}
      </div>
      {problem && (
        <p role="alert" className="tb-hard">
          {problem}
        </p>
      )}
    </Cell>
  );
}

/** Step 5. A style, then every part of it. */
export function ShapeCard({ b, shown }: { b: Builder; shown: UiSettings }) {
  const s = b.settings;
  const { setAt } = useShown();
  const L = LOOKS[s.look];
  const changed = s.radius !== L.radius || s.border !== L.border || s.shadow !== L.shadow || s.density !== L.density;
  return (
    <Step label="Shape" lead="Pick a style. Then change any part of it.">
      <div className="tb-looks" role="group" aria-label="Style" onPointerDown={() => setAt("style")} onFocus={() => setAt("style")}>
        {(Object.keys(LOOKS) as LookId[]).map((id) => (
          <Look key={id} id={id} b={b} shown={shown} />
        ))}
      </div>
      {changed && (
        <p className="tb-under">
          Based on {L.label}, with your changes.{" "}
          <button type="button" onClick={() => b.replace(withLook(s, s.look))}>
            Back to {L.label}
          </button>
        </p>
      )}
      <Cells>
        <Cell id="corners" title="Corners" value={`${s.radius}px`} note="Buttons, fields and cards." live={<Example html={CARD} />}>
          <Slider min={0} max={24} value={[s.radius]} onValueChange={([radius]) => b.update({ radius })} aria-label="Corner size in pixels" />
        </Cell>
        <Cell id="borders" title="Borders" note="The line around cards and fields." live={<Example html={LINES} />}>
          <Choose label="Borders" value={s.border} options={BORDERS} onPick={(border) => b.update({ border })} />
        </Cell>
        <Cell id="shadows" title="Shadows" note="How much cards lift off the page." live={<Example html={TWO} />}>
          <Choose label="Shadows" value={s.shadow} options={SHADOWS} onPick={(shadow) => b.update({ shadow })} />
        </Cell>
        <Cell id="spacing" title="Spacing" note="The room inside buttons, fields and cards." live={<Example html={FORM} />}>
          <Choose label="Spacing" value={s.density} options={SPACING} onPick={(density) => b.update({ density })} />
        </Cell>
        <Screens b={b} />
      </Cells>
    </Step>
  );
}
