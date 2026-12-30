"use client";

import { Copy, Download, Search, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Rule } from "@/components/bootstrap/Rule";
import { Button } from "@/components/ui/button";
import { ColourField, type Swatch } from "@/components/ui/colour-picker";
import { Segmented } from "@/components/ui/segmented";
import { SelectMenu } from "@/components/ui/select-menu";
import { Slider } from "@/components/ui/slider";
import { useCopy } from "@/components/ui-library/Code";
import type { Library } from "@/components/ui-library/useLibrary";
import { downloadBlob } from "@/lib/image/process";
import { searchIcons, type Icon } from "@/lib/icons/library";
import { WEIGHT_LABELS } from "@/lib/icons/phosphor";
import { PHOSPHOR_WEIGHTS } from "@/lib/icons/phosphor-meta";
import { EXPORT_SIZES, PRESETS, applyPreset, makerSvg, presetOf, svgToPng, type MakerFill, type MakerSettings, type MakerShape, type PresetId } from "@/lib/icons/maker";
import { buildScale } from "@/lib/ui-theme/scale";
import { colorHex, colorNames } from "@/lib/ui-theme/settings";
import { setHandoff } from "@/lib/store/handoff";
import { cn } from "@/lib/utils";
import { IconSvg } from "./shared";

const STARTERS = ["rocket", "shopping-cart", "heart", "camera", "shield-check", "sparkle", "lightning", "leaf", "chat-circle", "map-pin", "music-note", "gift", "coffee", "book-open", "chart-line", "bell"];
const STRIP = [16, 24, 32, 48, 64];
const SHAPES: { value: MakerShape; label: string }[] = [
  { value: "none", label: "None" },
  { value: "circle", label: "Circle" },
  { value: "rounded", label: "Rounded" },
  { value: "squircle", label: "Squircle" },
  { value: "square", label: "Square" },
];
const FILLS: { value: MakerFill; label: string }[] = [
  { value: "solid", label: "Solid" },
  { value: "soft", label: "Soft" },
  { value: "gradient", label: "Gradient" },
];

/** An SVG built by makerSvg from checked settings and icon data. */
function Art({ svg, className }: { svg: string; className?: string }) {
  return <span className={cn("block [&>svg]:block [&>svg]:size-full", className)} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function IconMaker({
  icons,
  m,
  setM,
  size,
  setSize,
  lib,
}: {
  icons: Icon[];
  m: MakerSettings;
  setM: (p: Partial<MakerSettings>) => void;
  size: number;
  setSize: (n: number) => void;
  lib: Library;
}) {
  const router = useRouter();
  const themeSwatches: Swatch[] = colorNames(lib.theme.settings).map((c) => ({ name: c, hex: colorHex(lib.theme.settings, c) }));
  const [dark, setDark] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileProblem, setFileProblem] = useState("");
  /** The theme's main colour as the background, a dark shade of it as the gradient's second colour. */
  const applyColours = (primary: string) => setM({ bg1: primary, bg2: buildScale(primary).shades[800] });
  const [find, setFind] = useState("");
  const [problem, setProblem] = useState("");
  const { copied, copy } = useCopy();
  const icon = icons.find((i) => i.base === m.icon || i.legacy?.includes(m.icon)) ?? icons.find((i) => i.base === "rocket") ?? icons[0];
  const preset = presetOf(m);
  const svg = (s: number, file = false) => makerSvg(m, icon.inner, s, { forFile: file });
  const pickList = useMemo(() => (find.trim() ? searchIcons(icons, find) : STARTERS.map((n) => icons.find((i) => i.base === n)).filter((i): i is Icon => !!i)).slice(0, 16), [icons, find]);
  const fileName = `${icon.name}-${size}`;

  const png = async () => {
    setProblem("");
    try {
      return await svgToPng(svg(size, true), size);
    } catch {
      setProblem("This browser couldn't draw the PNG. Download the SVG instead.");
      return null;
    }
  };
  const toIconRefactor = async () => {
    setProblem("");
    try {
      const blob = await svgToPng(svg(512, true), 512);
      setHandoff([new File([blob], `${icon.name}.png`, { type: "image/png" })]);
      router.push("/icon-refactor");
    } catch {
      setProblem("This browser couldn't draw the PNG for Icon Refactor.");
    }
  };

  return (
    <section aria-label="Icon maker" className="bp-part ic-view !pt-0">
      <Rule />
      <div className="ic-make">
        <div className="ic-made">
          <div>
            <div className="ic-line">
              <p>
                {icon.name} · {preset ? PRESETS[preset].label : "Custom"}
              </p>
              <Segmented
                label="Preview background"
                value={dark ? "dark" : "light"}
                options={[
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                ]}
                onChange={(v) => setDark(v === "dark")}
              />
            </div>
            <div className="ic-stage" data-dark={dark || undefined}>
              <Art svg={svg(256)} />
            </div>
            <div className="ic-strips">
              {(["light", "dark"] as const).map((bg) => (
                <div key={bg} role="group" aria-label={`Small sizes on ${bg}`}>
                  {STRIP.map((s) => (
                    <div key={s}>
                      <Art svg={svg(s)} className="shrink-0" />
                      <small>{s}</small>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <p className="ic-small">Check the small sizes. If the icon blurs at 16px, make it bigger or use a bolder weight.</p>
          </div>
        </div>

        <div className="ic-set">
          <div className="ic-part">
            <h3>Start from</h3>
            <div role="group" aria-label="Start from" className="ic-starts">
              {(Object.keys(PRESETS) as PresetId[]).map((id) => (
                <button key={id} type="button" aria-pressed={preset === id} onClick={() => setM(applyPreset(m, id))}>
                  <Art svg={makerSvg(applyPreset(m, id), icon.inner, 40)} className="size-10" />
                  {PRESETS[id].label}
                </button>
              ))}
            </div>
          </div>

          <div className="ic-part">
            <h3>
              Icon <small>{icon.name}</small>
            </h3>
            <label className="ic-look">
              <Search aria-hidden="true" />
              <input type="text" inputMode="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find an icon" aria-label="Find an icon for the maker" autoComplete="off" spellCheck={false} />
            </label>
            {pickList.length > 0 ? (
              <div role="group" aria-label="Icons to choose from" className="ic-find">
                {pickList.map((i) => (
                  <button key={i.base} type="button" aria-pressed={i.name === icon.name} aria-label={i.name} title={i.name} onClick={() => setM({ icon: i.base! })}>
                    <IconSvg icon={i} size={22} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="ic-small">No icons match. Try another word.</p>
            )}
            <div className="ic-row">
              <span>Size</span>
              <Slider aria-label="Size" min={30} max={100} step={2} value={[m.scale]} onValueChange={([scale]) => setM({ scale })} />
              <output>{m.scale}%</output>
            </div>
            <Segmented className="ic-six" label="Icon weight" value={m.weight} options={PHOSPHOR_WEIGHTS.map((w) => ({ value: w, label: WEIGHT_LABELS[w] }))} onChange={(weight) => setM({ weight })} />
            <div className="ic-row">
              <span>Colour</span>
              <ColourField size="sm" hexInput={false} label="Icon colour" value={m.fg ?? m.bg1} onChange={(fg) => setM({ fg })} swatches={themeSwatches} swatchesTitle="Theme colours" />
              {m.fg && (
                <button type="button" className="ic-link" onClick={() => setM({ fg: null })}>
                  Same as background
                </button>
              )}
            </div>
          </div>

          <div className="ic-part">
            <h3>Background</h3>
            <Segmented className="ic-six" label="Background shape" value={m.shape} options={SHAPES} onChange={(shape) => setM({ shape })} />
            {m.shape !== "none" && <Segmented label="Background fill" value={m.fill} options={FILLS} onChange={(fill) => setM({ fill })} />}
            <div className="ic-row">
              <span>Colours</span>
              <ColourField size="sm" hexInput={false} label="Background colour" value={m.bg1} onChange={(bg1) => setM({ bg1 })} swatches={themeSwatches} swatchesTitle="Theme colours" />
              {m.fill === "gradient" && m.shape !== "none" && <ColourField size="sm" hexInput={false} label="Second gradient colour" value={m.bg2} onChange={(bg2) => setM({ bg2 })} swatches={themeSwatches} swatchesTitle="Theme colours" />}
              <SelectMenu
                label="Take colours from a theme"
                placeholder="Take colours from a theme…"
                className="min-w-0 flex-1"
                value=""
                onChange={(id) => {
                  const t = lib.themes.find((x) => x.id === id);
                  if (!t) return;
                  if (t.id !== lib.theme.id) lib.setTheme(t.id);
                  applyColours(t.settings.colors.primary);
                }}
                items={lib.themes.map((t) => ({ value: t.id, label: t.label, dot: t.settings.colors.primary, meta: t.id === "file" ? "Your ui.css · this tab" : undefined }))}
                actions={[{ label: lib.file ? "Open another ui.css…" : "Open my ui.css…", icon: <Upload aria-hidden="true" />, onSelect: () => fileRef.current?.click() }]}
              />
              <input
                ref={fileRef}
                type="file"
                accept=".css,text/css"
                hidden
                aria-label="Open a ui.css file for the icon colours"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  const r = await lib.openFile(file);
                  if ("problem" in r) setFileProblem(r.problem);
                  else {
                    setFileProblem("");
                    applyColours(r.settings.colors.primary);
                  }
                }}
              />
            </div>
            {fileProblem && (
              <p role="alert" className="ic-bad">
                {fileProblem}
              </p>
            )}
          </div>

          <div className="ic-part">
            <h3>
              Save it <small>{size} px</small>
            </h3>
            <Segmented label="Export size" value={String(size)} options={EXPORT_SIZES.map((s) => ({ value: String(s), label: String(s) }))} onChange={(s) => setSize(Number(s))} />
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={async () => {
                  const b = await png();
                  if (b) downloadBlob(b, `${fileName}.png`);
                }}
              >
                <Download aria-hidden="true" /> PNG
              </Button>
              <Button variant="outline" onClick={() => downloadBlob(new Blob([svg(size, true)], { type: "image/svg+xml" }), `${fileName}.svg`)}>
                <Download aria-hidden="true" /> SVG
              </Button>
              <Button variant="outline" onClick={() => copy("svg", svg(size, true))}>
                <Copy aria-hidden="true" /> {copied ? "Copied" : "Copy SVG"}
              </Button>
            </div>
            {problem && (
              <p role="alert" className="ic-bad">
                {problem}
              </p>
            )}
            <p className="ic-small">
              Need a favicon, or app icons in every size?{" "}
              <button type="button" onClick={toIconRefactor} className="ic-link font-medium text-foreground">
                Open it in Icon Refactor
              </button>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
