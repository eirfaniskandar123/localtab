"use client";

import { Copy, Download, Search, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useMemo, useRef, useState } from "react";
import { Choose } from "@/components/theme-builder/parts";
import { Button } from "@/components/ui/button";
import { ColourField, type Swatch } from "@/components/ui/colour-picker";
import { SelectMenu } from "@/components/ui/select-menu";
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
import { Slide } from "./IconParts";
import { IconSvg } from "./shared";

const STARTERS = ["rocket", "shopping-cart", "heart", "camera", "shield-check", "sparkle", "lightning", "leaf", "chat-circle", "map-pin", "music-note", "gift", "coffee", "book-open", "chart-line", "bell"];
const STRIP = [16, 24, 32, 48, 64];

const WEIGHTS = PHOSPHOR_WEIGHTS.map((w) => [w, WEIGHT_LABELS[w]] as const);
const SIZES = EXPORT_SIZES.map((s) => [s as number, String(s)] as const);
const SHAPES: [MakerShape, string][] = [
  ["none", "None"],
  ["circle", "Circle"],
  ["rounded", "Rounded"],
  ["squircle", "Squircle"],
  ["square", "Square"],
];
const FILLS: [MakerFill, string][] = [
  ["solid", "Solid"],
  ["soft", "Soft"],
  ["gradient", "Gradient"],
];

/** An SVG built by makerSvg from checked settings and icon data. */
const Art = ({ svg }: { svg: string }) => <span className="ic-art" dangerouslySetInnerHTML={{ __html: svg }} />;

/** One setting: its name, and its choices beside it. */
const Row = ({ name, className, children }: { name: string; className?: string; children: ReactNode }) => (
  <div className="ic-row">
    <h3>{name}</h3>
    <div className={className}>{children}</div>
  </div>
);

function ColorInput({ label, value, onChange, swatches }: { label: string; value: string; onChange: (v: string) => void; swatches?: Swatch[] }) {
  return <ColourField size="sm" hexInput={false} label={label} value={value} onChange={onChange} swatches={swatches} swatchesTitle="Theme colours" />;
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
    <section aria-label="Icon maker" className="ic-maker">
      <div className="ic-set">
        <Row name="Start from">
          <div role="group" aria-label="Start from" className="ic-starts">
            {(Object.keys(PRESETS) as PresetId[]).map((id) => (
              <button key={id} type="button" aria-pressed={preset === id} onClick={() => setM(applyPreset(m, id))}>
                <Art svg={makerSvg(applyPreset(m, id), icon.inner, 48)} />
                {PRESETS[id].label}
              </button>
            ))}
          </div>
        </Row>
        <Row name="Icon">
          <label className="ic-pick-find">
            <Search aria-hidden="true" />
            <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find an icon" aria-label="Find an icon for the maker" autoComplete="off" />
          </label>
          <div role="group" aria-label="Icons to choose from" className="ic-picks">
            {pickList.map((i) => (
              <button key={i.name} type="button" aria-pressed={i.name === icon.name} aria-label={i.name} title={i.name} onClick={() => setM({ icon: i.base! })}>
                <IconSvg icon={i} size={24} />
              </button>
            ))}
          </div>
          {find.trim() && pickList.length === 0 && <p>No icons match. Try another word.</p>}
        </Row>
        <Row name="Weight">
          <Choose label="Icon weight" value={m.weight} options={WEIGHTS} onPick={(weight) => setM({ weight })} />
        </Row>
        <Row name="Size">
          <Slide name="" label="Icon size on the shape" value={m.scale} min={30} max={100} step={2} onChange={(scale) => setM({ scale })}>
            <output>{m.scale}%</output>
          </Slide>
        </Row>
        <Row name="Shape">
          <Choose label="Background shape" value={m.shape} options={SHAPES} onPick={(shape) => setM({ shape })} />
        </Row>
        {m.shape !== "none" && (
          <Row name="Fill">
            <Choose label="Background fill" value={m.fill} options={FILLS} onPick={(fill) => setM({ fill })} />
          </Row>
        )}
        <Row name="Colours" className="ic-ink-set">
          <div className="ic-inks">
            <span>
              <ColorInput swatches={themeSwatches} label="Icon colour" value={m.fg ?? m.bg1} onChange={(fg) => setM({ fg })} />
              Icon
            </span>
            <span>
              <ColorInput swatches={themeSwatches} label="Background colour" value={m.bg1} onChange={(bg1) => setM({ bg1 })} />
              Background
            </span>
            {m.fill === "gradient" && m.shape !== "none" && (
              <span>
                <ColorInput swatches={themeSwatches} label="Second gradient colour" value={m.bg2} onChange={(bg2) => setM({ bg2 })} />
                Second colour
              </span>
            )}
          </div>
          {m.fg && (
            <button type="button" className="ic-link" onClick={() => setM({ fg: null })}>
              Give the icon the background colour
            </button>
          )}
          <SelectMenu
            label="Take colours from a theme"
            placeholder="Take colours from a theme…"
            className="ic-themes"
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
          {fileProblem && (
            <p role="alert" className="ic-warn">
              {fileProblem}
            </p>
          )}
        </Row>
      </div>

      <div className="ic-result">
        <div className="ic-made">
          <Art svg={svg(256)} />
          <p>
            {icon.name} · {preset ? PRESETS[preset].label : "Custom"}
          </p>
        </div>
        <div className="ic-small">
          {(["light", "dark"] as const).map((bg) => (
            <div key={bg} role="img" aria-label={`Small sizes on ${bg}`} data-bg={bg}>
              {STRIP.map((s) => (
                <span key={s}>
                  <Art svg={svg(s)} />
                  <small>{s}</small>
                </span>
              ))}
            </div>
          ))}
        </div>
        <div className="ic-get">
          <div>
            <span>Size in px</span>
            <Choose label="Export size" value={size} options={SIZES} onPick={setSize} />
          </div>
          <div className="ic-saves">
            <Button
              onClick={async () => {
                const b = await png();
                if (b) downloadBlob(b, `${fileName}.png`);
              }}
            >
              <Download aria-hidden="true" /> Download PNG
            </Button>
            <Button variant="outline" onClick={() => downloadBlob(new Blob([svg(size, true)], { type: "image/svg+xml" }), `${fileName}.svg`)}>
              <Download aria-hidden="true" /> SVG
            </Button>
            <Button variant="outline" onClick={() => copy("svg", svg(size, true))}>
              <Copy aria-hidden="true" /> {copied ? "Copied" : "Copy SVG"}
            </Button>
          </div>
          {problem && (
            <p role="alert" className="ic-warn">
              {problem}
            </p>
          )}
          <p>
            For favicons and app icons in every size,{" "}
            <button type="button" className="ic-link" onClick={toIconRefactor}>
              open it in Icon Refactor
            </button>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
