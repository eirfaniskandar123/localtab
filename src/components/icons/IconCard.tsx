"use client";

import { Check, Copy, Download, X } from "lucide-react";
import { type Ref, useEffect, useRef, useState } from "react";
import { Choose } from "@/components/theme-builder/parts";
import { Button } from "@/components/ui/button";
import { useCopy } from "@/components/ui-library/Code";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import type { Library } from "@/components/ui-library/useLibrary";
import { downloadBlob } from "@/lib/image/process";
import { buttonCode, iconCode, svgFile, type Icon, type IconFormat, type IconStyle } from "@/lib/icons/library";
import { svgToPng } from "@/lib/icons/maker";
import { SPRITE_FILE } from "@/lib/icons/sprite";
import { WEIGHT_LABELS, parsePhosphorName } from "@/lib/icons/phosphor";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { Window } from "./IconParts";
import { IconSvg } from "./shared";

const FORMATS = [
  ["html", "HTML"],
  ["blade", "Blade"],
  ["svg", "SVG file"],
] as const;

/** Everything about one icon: how it looks, its code, and its files. It stands beside the icons, or in a sheet on a phone. */
export function IconCard({ icon, style, format, setFormat, colour, lib, tick, openInMaker, close, closeRef }: { icon: Icon; style: IconStyle; format: IconFormat; setFormat: (f: IconFormat) => void; /** The colour as a code, or undefined for the text colour. */ colour?: string; lib: Library; /** Ticked for your file or not, while you choose icons. */ tick?: { on: boolean; flip: () => void }; openInMaker: () => void; /** Only in a sheet. */ close?: () => void; closeRef?: Ref<HTMLButtonElement> }) {
  const [buttons, setButtons] = useState(false);
  const more = useRef<HTMLDetailsElement>(null);
  // On a short screen it opens below what is in view, so it comes up.
  useEffect(() => {
    if (buttons) more.current!.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [buttons]);
  const { copied, copy } = useCopy();
  const { name } = icon;
  const code = format === "blade" ? iconCode(icon, format, style) : formatHtml(iconCode(icon, format, style));
  const inButtons = format === "blade" ? "blade" : "html";
  const buttonsCode = inButtons === "blade" ? buttonCode(icon, inButtons) : formatHtml(buttonCode(icon, inButtons));
  const savePng = async () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" fill="${colour ?? "#18181b"}">${icon.inner}</svg>`;
    downloadBlob(await svgToPng(svg, 256), `${name}.png`);
  };
  const drawing = `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${icon.inner}</svg>`;
  const demo = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">
<button type="button" class="ui-btn">${drawing}Add to cart</button>
<button type="button" class="ui-btn ui-btn-outline">Checkout${drawing}</button>
<button type="button" class="ui-btn ui-btn-icon" aria-label="Open cart" title="Open cart">${drawing}</button>
</div>`;

  return (
    <>
      <div className="ic-name">
        <h2>{name}</h2>
        <button type="button" aria-label={`Copy the name ${name}`} title="Copy the name" onClick={() => copy("name", name)}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        </button>
        {tick && (
          <Button variant="outline" className="ic-tick-it h-8 px-3" aria-pressed={tick.on} onClick={tick.flip}>
            {tick.on && <Check aria-hidden="true" />}
            {tick.on ? "Ticked" : "Tick it"}
          </Button>
        )}
        {close && (
          <button ref={closeRef} type="button" className="ic-close" aria-label="Close" onClick={close}>
            <X aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="ic-big" style={{ color: colour }}>
        <IconSvg key={name} icon={icon} size={104} />
        <p>
          <IconSvg icon={icon} size={Math.min(style.size, 48)} />
          <span>
            {style.size}px · {WEIGHT_LABELS[parsePhosphorName(name)?.weight ?? "regular"].toLowerCase()} weight
          </span>
        </p>
      </div>
      {icon.aliases.length > 0 && <p className="ic-note">Also called {icon.aliases.join(", ")}</p>}
      <Choose label="Code for" value={format} options={FORMATS} onPick={setFormat} />
      <Window file={format === "svg" ? `${name}.svg` : format === "blade" ? "page.blade.php" : "page.html"} code={code} copy={`Copy ${name} as ${FORMATS.find(([f]) => f === format)![1]}`} />
      <p className="ic-note">
        {format === "svg"
          ? "This is the whole drawing. It needs no other file."
          : `It draws from ${SPRITE_FILE}, the file with your icons. ${tick ? "Tick this icon to put it in." : "Press Export icons to make it."} An icon on its own needs a label for screen readers.`}
      </p>
      <div className="ic-saves">
        <Button
          variant="outline"
          className="h-9 px-3"
          onClick={() => downloadBlob(new Blob([svgFile(icon, style)], { type: "image/svg+xml" }), `${name}.svg`)}
        >
          <Download aria-hidden="true" /> SVG
        </Button>
        <Button variant="outline" className="h-9 px-3" onClick={savePng}>
          <Download aria-hidden="true" /> PNG
        </Button>
        <Button variant="outline" className="h-9 px-3" onClick={openInMaker}>
          Open in Icon maker
        </Button>
      </div>
      <details ref={more} className="ic-more" open={buttons} onToggle={(e) => setButtons(e.currentTarget.open)}>
        <summary>In a button</summary>
        {buttons && (
          <div>
            <div className="ic-frame">
              <LazyFrame title={`${name} in buttons`} html={demo} theme={{ css: lib.css, mode: "light", font: lib.font }} minHeight={86} />
            </div>
            <Window file={inButtons === "blade" ? "page.blade.php" : "page.html"} code={buttonsCode} copy={`Copy the buttons with ${name}`} />
            <p className="ic-note">A button with only an icon needs a label. Screen readers read it out, and it shows as a tooltip.</p>
          </div>
        )}
      </details>
    </>
  );
}
