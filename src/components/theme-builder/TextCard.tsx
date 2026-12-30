"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { UI_FONTS, type UiFontId, fontStack } from "@/lib/ui-theme/settings";
import { Example } from "./Example";
import { FontUpload } from "./FontUpload";
import { Cell, Cells, Choose, Step } from "./parts";
import type { Builder } from "./useBuilder";

const FONT_NOTE: Partial<Record<UiFontId, string>> = {
  inherit: "What your page has",
  system: "The device's own font",
  geist: "Clean and technical",
  inter: "Neutral, very readable",
  "dm-sans": "Friendly and geometric",
  "plus-jakarta-sans": "Modern, a little round",
  "ibm-plex-sans": "Sturdy, a little serious",
  nunito: "Soft and round",
  figtree: "Warm and clear",
};
const SIZES = [[14, "14px"], [15, "15px"], [16, "16px"]] as const;
const SIZE_NOTE: Record<number, string> = { 14: "Compact. More fits on a screen.", 15: "Comfortable for most apps.", 16: "The same as Bootstrap's own text." };
const WEIGHTS = [[600, "Semibold"], [700, "Bold"], [800, "Extra bold"]] as const;

const line = (times: number, words: string, head = false) =>
  `<p style="font-size:calc(var(--ui-text-base) * ${times});line-height:1.3${head ? ";font-weight:var(--ui-head-weight);letter-spacing:var(--ui-tracking)" : ""}">${words}</p>`;
const TEXT = `<div style="display:grid;gap:9px;align-content:center;padding:22px;height:100%">${line(1.75, "Page title", true)}${line(1.125, "Card title", true)}${line(1, "Body text and fields")}${line(0.875, "Labels and badges")}${line(0.8, "Helper text")}</div>`;
const HEADING = `<div style="display:grid;align-content:center;padding:22px;height:100%"><p style="font-size:calc(var(--ui-text-base) * 2);line-height:1.15;font-weight:var(--ui-head-weight);letter-spacing:var(--ui-tracking);margin-bottom:8px">Orders this week</p><p>12 orders are waiting for you.</p></div>`;

/** Step 4. The font, its size and the weight of headings. */
export function TextCard({ b }: { b: Builder }) {
  const s = b.settings;
  const [adding, setAdding] = useState(false);
  const own = s.font === "custom";
  const stackOf = (font: UiFontId) => fontStack({ ...s, font }) ?? 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const why =
    s.font === "inherit"
      ? "Components use the font your page already has. Nothing is downloaded."
      : own
        ? "ui.css loads your font from a fonts folder next to it. The Export step puts both in one ZIP."
        : UI_FONTS[s.font].google
          ? "The file loads this font from Google Fonts, with one line at the top."
          : "Every device has its own. Nothing is downloaded.";
  return (
    <Step label="Text" lead="Pick a font, then how large and how heavy it is.">
      <div className="tb-fonts" role="group" aria-label="Body font" data-setting="font">
        {(Object.keys(UI_FONTS) as UiFontId[])
          .filter((id) => id !== "custom")
          .map((id) => (
            <button key={id} type="button" aria-pressed={s.font === id} onClick={() => (b.update({ font: id }), setAdding(false))}>
              <i style={{ fontFamily: stackOf(id) }} aria-hidden="true">
                Aa
              </i>
              <b>{UI_FONTS[id].label}</b>
              <small>{FONT_NOTE[id]}</small>
            </button>
          ))}
        {s.customFont ? (
          <button type="button" aria-pressed={own} onClick={() => (b.update({ font: "custom" }), setAdding(true))}>
            <i style={{ fontFamily: stackOf("custom") }} aria-hidden="true">
              Aa
            </i>
            <b>{s.customFont.family}</b>
            <small>Your own font</small>
          </button>
        ) : (
          <button type="button" aria-expanded={adding} onClick={() => setAdding(!adding)}>
            <i aria-hidden="true">
              <Plus />
            </i>
            <b>Your own font</b>
            <small>Add its files</small>
          </button>
        )}
      </div>
      {adding || own ? (
        <div className="tb-under">
          <FontUpload b={b} />
        </div>
      ) : (
        <p className="tb-under">{why}</p>
      )}
      <Cells>
        <Cell id="size" title="Base size" value={`${s.base}px`} note={SIZE_NOTE[s.base] ?? "Every other size grows from it."} live={<Example html={TEXT} />}>
          <Choose label="Base size" value={s.base} options={SIZES} onPick={(base) => b.update({ base })} />
        </Cell>
        <Cell id="weight" title="Heading weight" value={s.headWeight} note="How heavy titles are." live={<Example html={HEADING} />}>
          <Choose label="Heading weight" value={s.headWeight} options={WEIGHTS} onPick={(headWeight) => b.update({ headWeight })} />
        </Cell>
      </Cells>
    </Step>
  );
}
