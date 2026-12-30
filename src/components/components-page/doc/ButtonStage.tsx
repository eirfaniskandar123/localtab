"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useShow } from "@/components/bootstrap/motion";
import { ColourField } from "@/components/ui/colour-picker";
import { ScreenSwitch } from "@/components/ui/icon-switch";
import { BootstrapFrame } from "@/components/ui-library/BootstrapFrame";
import { DEVICE_WIDTHS, type Device } from "@/components/ui-library/DeviceFrame";
import { type Btn, btnBlade, btnHtml } from "@/lib/ui-theme/components/button";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { forcedStatesCss } from "@/lib/ui-theme/library";
import { buildScale } from "@/lib/ui-theme/scale";
import { type SHADES, UI_COLORS, colorHex, colorNames } from "@/lib/ui-theme/settings";
import { Code } from "./Code";
import { useLib } from "./library";
import { Option, Options, Pick, PickColour, PickShade } from "./Pick";
import { CodeChoice, LookChoice } from "./ShowIn";

const STYLES = [["solid", "Solid"], ["soft", "Soft"], ["outline", "Outline"], ["ghost", "Ghost"], ["link", "Link"]] as const;
const SIZES = [["sm", "Small"], ["md", "Normal"], ["lg", "Large"]] as const;
const ICONS = [["none", "None"], ["start", "Before"], ["end", "After"], ["only", "Only"]] as const;
const STATES = [["normal", "Normal"], ["hover", "Hover"], ["focus", "Focus"], ["pressed", "Pressed"], ["disabled", "Disabled"], ["loading", "Loading"]] as const;
const FORCED: Partial<Record<(typeof STATES)[number][0], string>> = { hover: "is-hover", focus: "is-focus", pressed: "is-hover is-active" };
const WIDTHS = [["fits", "Fits"], ["full", "Full"]] as const;
type Shade = (typeof SHADES)[number];

interface Choice {
  variant: (typeof STYLES)[number][0];
  color: string;
  /** A colour code in place of a theme colour. */
  code: string | null;
  /** Null: the colour itself. */
  shade: Shade | null;
  size: (typeof SIZES)[number][0];
  icon: (typeof ICONS)[number][0];
  state: (typeof STATES)[number][0];
  width: (typeof WIDTHS)[number][0];
}
const START: Choice = { variant: "solid", color: "primary", code: null, shade: null, size: "md", icon: "none", state: "normal", width: "fits" };

/** The button stands in the middle of the screen it is on. */
const STAGE = "body{display:grid;place-items:center;min-height:100vh;padding:0 16px;overflow:hidden}.cx-b:has(.ui-btn-block){width:100%}";
/** How large it is drawn at most: on a sheet, and on a phone of your own. */
const ZOOM = { sheet: 2.2, small: 1.4 };

/** Where the button is on the sheet, and its real sizes. */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  pad: number;
  tall: number;
  side: number;
  corner: number;
  text: number;
  /** The room between the icon and the words, when it has both. */
  gap: { x: number; w: number; size: number } | null;
}

/** Try the button: a real one on a sheet, with its sizes drawn around it, and its code. */
export function ButtonStage() {
  const lib = useLib();
  const [p, setP] = useState(START);
  const [box, setBox] = useState<Box | null>(null);
  const [screen, setScreen] = useState<Device>("phone");
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const see = new ResizeObserver(() => sheet.current && setRoom({ w: sheet.current.clientWidth, h: sheet.current.clientHeight }));
    see.observe(sheet.current!);
    return () => see.disconnect();
  }, []);
  // The screen is drawn as large as fits. A small phone has no room for one, so there it is only the button.
  const small = room.w > 0 && room.w < 600;
  const px = small ? Math.round(room.w / ZOOM.small) : DEVICE_WIDTHS[screen];
  const zoom = room.w ? Math.min(small ? ZOOM.small : ZOOM.sheet, room.w / px) : 1;
  const left = Math.max(0, (room.w - px * zoom) / 2);
  const place = useRef({ zoom, left });
  place.current = { zoom, left };
  // While the screen takes its new width, the lines are away. Then they are drawn again.
  const [moving, setMoving] = useState(false);
  const goTo = (to: Device) => {
    if (to === screen) return;
    setScreen(to);
    setMoving(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  };
  const set = (patch: Partial<Choice>) => setP((was) => ({ ...was, ...patch }));
  const theme = lib.theme.settings;
  // A colour this ui.css doesn't have falls back to primary.
  const color = colorNames(theme).includes(p.color) ? p.color : "primary";
  const hex = p.code ?? colorHex(theme, color);
  const scale = useMemo(() => buildScale(hex), [hex]);
  const shown = p.shade ? scale.shades[p.shade] : hex;
  const btn: Btn = {
    label: "Save order",
    variant: p.variant,
    color: p.code ? `[${shown}]` : p.shade ? `${color}-${p.shade}` : color,
    size: p.size,
    icon: p.icon === "none" ? undefined : "check",
    iconEnd: p.icon === "end",
    iconOnly: p.icon === "only",
    disabled: p.state === "disabled",
    loading: p.state === "loading",
    block: p.width === "full",
  };
  const html = btnHtml(btn);
  const forced = FORCED[p.state];
  const drawn = forced ? html.replace('class="ui-btn', `class="${forced} ui-btn`) : html;
  const css = useMemo(() => `${lib.exampleCss}\n${forcedStatesCss(lib.css)}\n${STAGE}`, [lib.exampleCss, lib.css]);

  const doc = useRef<Document | null>(null);
  const measure = useCallback(() => {
    const el = doc.current?.querySelector<HTMLElement>(".cx-b > *");
    // Before its ui.css is there, it's the browser's own grey button.
    if (!el?.offsetHeight || !doc.current?.getElementById("pt")?.textContent) return;
    const { zoom, left } = place.current;
    const by = el.getBoundingClientRect();
    const at = { x: by.x * zoom + left, y: by.y * zoom, width: by.width * zoom, height: by.height * zoom };
    const style = getComputedStyle(el);
    const side = parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth);
    const pic = el.querySelector("svg,.ui-spinner")?.getBoundingClientRect();
    const size = parseFloat(style.columnGap);
    const gap = pic && el.textContent?.trim() && size ? { x: (pic.x + pic.width / 2 < by.x + by.width / 2 ? pic.right : pic.x - size) * zoom + left, w: size * zoom, size: Math.round(size * 10) / 10 } : null;
    setBox({ x: at.x, y: at.y, w: at.width, h: at.height, pad: side * zoom, tall: el.offsetHeight, side: Math.round(parseFloat(style.paddingLeft)), corner: Math.round(parseFloat(style.borderTopLeftRadius)), text: Math.round(parseFloat(style.fontSize)), gap });
  }, []);
  /** The same button takes the new classes, so its colours go over into each other. */
  const draw = useCallback(
    (to: string) => {
      const el = doc.current?.querySelector(".cx-b > *");
      if (!el) return;
      const t = el.ownerDocument.createElement("div");
      t.innerHTML = to;
      const next = t.firstElementChild!;
      for (const { name } of [...el.attributes]) if (!next.hasAttribute(name)) el.removeAttribute(name);
      for (const { name, value } of [...next.attributes]) if (el.getAttribute(name) !== value) el.setAttribute(name, value);
      if (el.innerHTML !== next.innerHTML) el.innerHTML = next.innerHTML;
      measure();
    },
    [measure],
  );
  const latest = useRef(drawn);
  latest.current = drawn;
  const sizes = useRef<ResizeObserver | null>(null);
  const wire = useCallback(
    (d: Document) => {
      doc.current = d;
      draw(latest.current);
      sizes.current?.disconnect();
      sizes.current = new ResizeObserver(measure);
      sizes.current.observe(d.body);
      const el = d.querySelector(".cx-b > *");
      if (el) sizes.current.observe(el);
    },
    [draw, measure],
  );
  useEffect(() => () => sizes.current?.disconnect(), []);
  useEffect(() => draw(drawn), [draw, drawn]);
  // Another ui.css can change the corners alone, which isn't a new size.
  useEffect(() => {
    const t = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(t);
  }, [css, measure, zoom, left]);
  useEffect(() => {
    if (!moving) return;
    const t = setTimeout(() => {
      measure();
      setMoving(false);
    }, 580);
    return () => clearTimeout(t);
  }, [moving, screen, measure]);

  // It shows what it can do once, by itself, and ends where it began.
  const all = useRef<HTMLElement>(null);
  useShow(all, [
    [1500, () => set({ variant: "soft" })],
    [2500, () => set({ variant: "outline", color: "danger" })],
    [3500, () => set({ variant: "solid", color: "success", icon: "start" })],
    [4500, () => set({ size: "lg" })],
    [5700, () => setP(START)],
  ]);

  const lang = lib.lang === "blade" ? "Blade" : "HTML";
  return (
    <section id="playground" ref={all} aria-label="Try the button" className="cx-try">
      <div className="cx-card cx-tryer">
        <Options>
          <Option name="Style">
            <Pick label="Style" value={p.variant} options={STYLES} onPick={(variant) => set({ variant })} />
          </Option>
          <Option name="State">
            <Pick label="State" value={p.state} options={STATES} onPick={(state) => set({ state })} />
          </Option>
          <Option name="Size">
            <Pick label="Size" value={p.size} options={SIZES} onPick={(size) => set({ size })} />
          </Option>
          <Option name="Colour">
            <PickColour label="Colour" value={p.code ? "" : color} options={[...UI_COLORS, ...theme.extraColors.map((c) => c.name)].map((c) => [c, c, colorHex(theme, c)] as const)} onPick={(c) => set({ color: c, code: null, shade: null })} />
            <ColourField label="Your own colour" value={hex} onChange={(code) => set({ code, shade: null })} />
          </Option>
          <Option name="Icon">
            <Pick label="Icon" value={p.icon} options={ICONS} onPick={(icon) => set({ icon })} />
          </Option>
          <Option name="Width">
            <Pick label="Width" value={p.width} options={WIDTHS} onPick={(width) => set({ width })} />
          </Option>
          <Option name="Shade" wide>
            <PickShade label="Shade" value={p.shade ?? scale.anchor} scale={scale} onPick={(s) => set({ shade: s === scale.anchor ? null : s })} />
            <output>{shown}</output>
          </Option>
        </Options>
        <div className="cx-display">
          <LookChoice>{!small && <ScreenSwitch value={screen} onPick={goTo} />}</LookChoice>
          {/* The lines around the button are in its own colour. */}
          <div ref={sheet} className="cx-stage" data-mode={lib.mode} data-drawn={box ? "" : undefined} data-moving={moving ? "" : undefined} data-full={p.width === "full" ? "" : undefined} style={{ "--ground": lib.ground, "--draw": shown } as CSSProperties}>
            <div className="cx-screen" data-small={small ? "" : undefined} style={{ width: px, height: room.h / zoom, transform: `translateX(${left}px) scale(${zoom})`, "--thin": `${1 / zoom}px` } as CSSProperties}>
              <BootstrapFrame title="Playground preview" body={`<div class="cx-b">${btnHtml({ label: "Save order" })}</div>`} themeCss={css} mode={lib.mode} font={lib.font} minHeight={0} wire={wire} />
            </div>
            {box && !moving && (
              <div className="cx-dims" aria-hidden="true" style={{ "--x": `${box.x}px`, "--y": `${box.y}px`, "--w": `${box.w}px`, "--h": `${box.h}px`, "--p": `${box.pad}px` } as CSSProperties}>
                <i data-line="left" />
                <i data-line="right" />
                <i data-line="top" />
                <i data-line="bottom" />
                <b />
                <b />
                <b />
                <b />
                <span data-size="tall">Height {box.tall} px</span>
                {/* Without room at the sides, there is only the border. */}
                {box.side > 2 && <span data-size="side">Padding {box.side} px</span>}
                {box.gap && (
                  <span data-size="gap" style={{ "--at": `${box.gap.x}px`, "--p": `${box.gap.w}px` } as CSSProperties}>
                    Gap {box.gap.size} px
                  </span>
                )}
                {p.variant !== "link" && <span data-size="corner">Corner {box.corner} px</span>}
              </div>
            )}
          </div>
        </div>
        {/* The same numbers in a row, for a phone: there is no room for the words around the button. */}
        {box && (
          <dl className="cx-specs">
            {[
              ["Height", box.tall],
              ["Padding", box.side > 2 ? box.side : 0],
              ...(box.gap ? [["Gap", box.gap.size]] : []),
              ...(p.variant !== "link" ? [["Corner", box.corner]] : []),
              ["Text", box.text],
            ].map(([name, n]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{n} px</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <Code name={<CodeChoice label="Code to show" />} code={lib.lang === "blade" ? btnBlade(btn) : formatHtml(html)} copy={`Copy the playground ${lang}`} marks />
      <p className="cx-first">
        First time? <a href="#setup">Add it to your project</a> in {lib.lang === "blade" ? "three" : "two"} steps.
      </p>
    </section>
  );
}
