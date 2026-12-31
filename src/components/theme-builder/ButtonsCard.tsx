"use client";

import { Check } from "lucide-react";
import { useMemo, useState } from "react";
import { ColourField } from "@/components/ui/colour-picker";
import { Switch } from "@/components/ui/switch";
import { BootstrapFrame, type PreviewFont } from "@/components/ui-library/BootstrapFrame";
import { statesScreen } from "@/lib/ui-theme/builder";
import { partHex, textShade, themeSurfaces } from "@/lib/ui-theme/css";
import { forcedStatesCss, smallCss } from "@/lib/ui-theme/library";
import { type Scale, buildScale, contrast, inkOn } from "@/lib/ui-theme/scale";
import { type ButtonColours, type UiSettings, colorHex, colorNames } from "@/lib/ui-theme/settings";
import { Example } from "./Example";
import { nameOf } from "./names";
import { Cell, Cells, Choose, Row, Rows, Step, Strip } from "./parts";
import { stateCss } from "./points";
import type { Builder } from "./useBuilder";
import { useShown } from "./view";

type Part = keyof ButtonColours;
type State = "normal" | "hover" | "press" | "selected" | "quiet";
const STATES: [State, string, string][] = [
  ["normal", "Normal", ""],
  ["hover", "Hover", "Under the mouse."],
  ["press", "Pressed", "While it is held down."],
  ["selected", "Selected", "A button that stays chosen, like a filter. Give it aria-pressed=\"true\"."],
  ["quiet", "Soft and outline", "Buttons without a filled background. Dark mode takes the matching light shade."],
];
const PARTS: Record<Exclude<State, "normal" | "quiet">, [Part, Part]> = { hover: ["hover", "hoverText"], press: ["press", "pressText"], selected: ["selected", "selectedText"] };

/** What ui.css works out, one of the colour's own shades, or any other code. */
function PickShade({ label, scale, value, auto, onPick }: { label: string; scale: Scale; value: string | undefined; /** Shown in the code box until you choose. */ auto: string; onPick: (v: string | undefined) => void }) {
  return (
    <>
      <Choose label={`${label}, automatic or not`} value={value ? "own" : "auto"} options={[["auto", "Automatic"]]} onPick={() => onPick(undefined)} />
      <Strip label={label} scale={scale} value={value} onPick={(sh) => onPick(String(sh))} />
      <ColourField label={`${label} of your own`} value={value ? partHex(value, scale) : auto} onChange={onPick} />
    </>
  );
}

const NOW: Partial<Record<State, string>> = { hover: " is-hover", press: " is-active" };
const INKS: [string, string][] = [["auto", "Automatic"], ["#ffffff", "White"], ["#111827", "Dark"]];
/** The words on a filled button. */
function PickWords({ label, value, on, auto, scale, onPick }: { label: string; value: string | undefined; /** The background they stand on, when it is known. */ on: string | null; /** What automatic gives. */ auto: string; scale: Scale; onPick: (v: string | undefined) => void }) {
  const ink = value ? partHex(value, scale) : auto;
  const ratio = on && value ? contrast(ink, on) : null;
  return (
    <>
      <Choose label={label} value={value ?? "auto"} options={INKS} onPick={(v) => onPick(v === "auto" ? undefined : v)} />
      <ColourField label={`${label} of your own`} value={ink} onChange={onPick} />
      {ratio !== null && ratio < 4.5 && (
        <p role="status" className="tb-hard">
          These words are hard to read on this colour ({ratio.toFixed(1)} to 1). Aim for 4.5 or more.
        </p>
      )}
    </>
  );
}

const button = (words: string, cls = "", more = "") => `<button type="button" class="ui-btn${cls}"${more}>${words}</button>`;
const middle = (html: string) => `<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:center;height:100%;min-height:132px;padding:20px">${html}</div>`;
const BOOTSTRAP = `<div class="d-flex flex-wrap gap-2 align-items-center justify-content-center p-3">${["primary", "success", "danger"].map((c) => `<button type="button" class="btn btn-${c}">${c[0].toUpperCase()}${c.slice(1)}</button>`).join("")}<span class="badge text-bg-warning">Warning</span></div>`;

/** Step 3. One colour and one state at a time, with every state below them. Then what is the same for every colour. */
export function ButtonsCard({ b, shown, font }: { b: Builder; /** The settings a moment later, for the frames. */ shown: UiSettings; font: PreviewFont | null }) {
  const s = b.settings;
  const { colour, setColour, setAt, mode, darkOff } = useShown();
  const [state, setState] = useState<State>("hover");
  const names = colorNames(s);
  const c = names.includes(colour) ? colour : "primary";
  const name = nameOf(c);
  const hex = colorHex(s, c);
  const scale = useMemo(() => buildScale(hex), [hex]);
  const mine: ButtonColours = s.buttons[c] ?? {};
  const set = (part: Part, v: string | undefined) => {
    const next = { ...mine };
    if (v === undefined) delete next[part];
    else next[part] = v;
    b.update({ buttons: { ...s.buttons, [c]: next } });
  };
  const bg = (part: Part) => (mine[part] ? partHex(mine[part], scale) : null);
  const [, title, note] = STATES.find(([k]) => k === state)!;

  const css = useMemo(() => smallCss(shown), [shown]);
  const states = useMemo(() => `${css}\n${forcedStatesCss(css)}`, [css]);
  // Another colour's name can come a moment after its look.
  const drawn = colorNames(shown).includes(c) ? c : "primary";
  const look = darkOff ? "light" : mode;
  const cls = c === "primary" ? "" : ` ui-btn-${c}`;

  const nowHtml = ["", " ui-btn-soft", " ui-btn-outline", " ui-btn-ghost"].map((kind) => button("Save", `${cls}${kind}${NOW[state] ?? ""}`, ' style="flex:0 1 76px;min-width:0;padding-inline:4px"' + (state === "selected" ? ' aria-pressed="true"' : ""))).join("");

  return (
    <Step label="Buttons" lead="Pick a colour and a state, then change it. Every state is below.">
      <div onPointerDown={() => setAt(state)} onFocus={() => setAt(state)}>
        <Rows>
          <Row name="Colour">
            <div role="group" aria-label="Button colours" className="tb-dots-row">
              {names.map((n) => (
                <button key={n} type="button" aria-pressed={n === c} onClick={() => setColour(n)}>
                  <i style={{ background: colorHex(s, n), color: inkOn(colorHex(s, n)) }}>{n === c && <Check aria-hidden="true" />}</i>
                  {nameOf(n)}
                </button>
              ))}
            </div>
          </Row>
          <Row name="State">
            <Choose label="State" value={state} options={STATES.map(([k, t]) => [k, t] as const)} onPick={setState} />
            {state !== "quiet" && note && <small>{note}</small>}
          </Row>
          <Row name="Background">
            {state === "normal" ? (
              <p>
                Exactly the colour you chose, <code>{hex}</code>. Change it in the Colour step.
              </p>
            ) : state === "quiet" ? (
              <p>{note}</p>
            ) : (
              <PickShade label={`${title} background`} scale={scale} value={mine[PARTS[state][0]]} auto={hex} onPick={(v) => set(PARTS[state][0], v)} />
            )}
          </Row>
          <Row name="Words">
            {state === "normal" ? (
              <PickWords label="Button words" scale={scale} value={mine.text} on={hex} auto={inkOn(hex)} onPick={(v) => set("text", v)} />
            ) : state === "quiet" ? (
              <PickShade label="Quiet words" scale={scale} value={mine.quiet} auto={textShade(scale, themeSurfaces(s).light.bg, "light")} onPick={(v) => set("quiet", v)} />
            ) : (
              <PickWords
                label={`${title} words`}
                scale={scale}
                value={mine[PARTS[state][1]]}
                on={bg(PARTS[state][0])}
                auto={bg(PARTS[state][0]) ? inkOn(bg(PARTS[state][0])!) : mine.text ? partHex(mine.text, scale) : inkOn(hex)}
                onPick={(v) => set(PARTS[state][1], v)}
              />
            )}
          </Row>
        </Rows>
        <div className="tb-now">
          <small>{state === "quiet" ? "Normal" : title}</small>
          <Example html={`<div style="display:flex;gap:8px;align-items:center;padding:10px 4px">${nowHtml}</div>`} />
        </div>
        <div className="tb-board">
          <div className="tb-bar">
            <p>
              {Object.keys(mine).length > 0 ? (
                <>
                  {name} has button colours of its own.{" "}
                  <button type="button" onClick={() => b.update({ buttons: Object.fromEntries(Object.entries(s.buttons).filter(([n]) => n !== c)) })}>
                    Make them automatic
                  </button>
                </>
              ) : (
                <>{name} is automatic: ui.css works out every state.</>
              )}
            </p>
          </div>
          <BootstrapFrame title="All states" body={statesScreen(drawn)} themeCss={states + stateCss(state)} mode={look} font={font} minHeight={0} />
        </div>
      </div>
      <Cells title="Every colour">
        <Cell id="hover-all" title="Hover strength" note="How much darker an automatic button gets." span={4} live={<Example html={middle(button("Normal", cls) + button("Hover", `${cls} is-hover`))} />}>
          <Choose label="Hover" value={s.hover} options={[["subtle", "Subtle"], ["medium", "Medium"], ["strong", "Strong"]]} onPick={(hover) => b.update({ hover })} />
        </Cell>
        <Cell id="press-all" title="Press" note="How far a button goes in." span={4} live={<Example live html={middle(button("Press me", `${cls} ui-btn-lg`))} />}>
          <Choose label="Pressed" value={s.press} options={[["none", "None"], ["slight", "Slight"], ["deep", "Deep"]]} onPick={(press) => b.update({ press })} />
        </Cell>
        <Cell id="disabled" title="Disabled" note="How faded a switched-off button looks." span={4} live={<Example html={middle(button("On", cls) + button("Off", cls, " disabled"))} />}>
          <Choose label="Disabled" value={s.disabled} options={[[40, "Very faded"], [55, "Faded"], [70, "A little"]]} onPick={(disabled) => b.update({ disabled })} />
        </Cell>
        <Cell id="focus" title="Focus ring" note="The outline for people who use the keyboard." live={<Example html={middle(button("Save", `${cls} is-focus`) + button("Cancel", `${cls} ui-btn-outline is-focus`))} />}>
          <div className="tb-lines">
            <span aria-hidden="true">Width</span>
            <Choose label="Ring width" value={s.ring.width} options={[[1, "1px"], [2, "2px"], [3, "3px"], [4, "4px"]]} onPick={(width) => b.update({ ring: { ...s.ring, width } })} />
            <span aria-hidden="true">Colour</span>
            <Choose label="Ring colour" value={s.ring.color} options={[["match", "Button's"], ["primary", "Primary"], ["text", "Text"]]} onPick={(color) => b.update({ ring: { ...s.ring, color } })} />
            <span aria-hidden="true">Gap</span>
            <Choose label="Ring gap" value={s.ring.gap} options={[[0, "None"], [2, "2px"], [4, "4px"]]} onPick={(gap) => b.update({ ring: { ...s.ring, gap } })} />
          </div>
        </Cell>
        <Cell
          id="bootstrap"
          title="Bootstrap's own buttons"
          note={
            <>
              <code>btn btn-success</code> keeps Bootstrap&apos;s green until you turn this on. Then <code>btn-…</code>, <code>bg-…</code>, <code>text-…</code> and <code>alert-…</code> take your colours, on every page with this file.
            </>
          }
          live={<BootstrapFrame title="Bootstrap's own buttons" body={BOOTSTRAP} themeCss={`${css}\nbody{display:grid;min-height:100vh;align-content:center}`} mode={look} minHeight={132} />}
        >
          <label htmlFor="tb-bootstrap" className="tb-switch">
            <Switch id="tb-bootstrap" checked={s.bootstrap} onCheckedChange={(bootstrap) => b.update({ bootstrap })} />
            Use my colours on Bootstrap&apos;s own buttons too
          </label>
        </Cell>
      </Cells>
    </Step>
  );
}
