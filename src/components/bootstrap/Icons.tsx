"use client";

import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useRef, useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { Slider } from "@/components/ui/slider";
import { iconCode, type IconColor, type IconFormat } from "@/lib/icons/library";
import { phosphorName, WEIGHT_LABELS } from "@/lib/icons/phosphor";
import { PHOSPHOR_WEIGHTS, type PhosphorWeight } from "@/lib/icons/phosphor-meta";
import { SPRITE_FILE } from "@/lib/icons/sprite";
import { CodeWindow } from "./CodeWindow";
import type { WallIcon } from "./data";
import { useLook } from "./look";
import { useShow } from "./motion";

const FORMATS: { value: IconFormat; label: string }[] = [
  { value: "html", label: "HTML" },
  { value: "blade", label: "Blade" },
  { value: "svg", label: "SVG" },
];
const COLOURS: [IconColor, string][] = [
  ["text", "Text"],
  ["primary", "Primary"],
  ["success", "Success"],
  ["danger", "Danger"],
];

const Draw = ({ inner, size }: { inner: string; size?: number }) => <svg viewBox="0 0 256 256" width={size} height={size} fill="currentColor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: inner }} />;

/** A wall of icons. The weight, size and colour change all of them, and the picked one shows its code. */
export function Icons({ icons }: { icons: WallIcon[] }) {
  const { look } = useLook();
  const [weight, setWeight] = useState<PhosphorWeight>("regular");
  // Each new weight goes over the wall as a wave.
  const [wave, setWave] = useState(0);
  const wear = (w: PhosphorWeight) => {
    setWeight(w);
    setWave((n) => n + 1);
  };
  const box = useRef<HTMLDivElement>(null);
  useShow(box, [
    [350, () => wear("bold")],
    [1350, () => wear("fill")],
    [2350, () => wear("regular")],
  ]);
  const [size, setSize] = useState(24);
  const [colour, setColour] = useState<IconColor>("text");
  const [picked, setPicked] = useState(icons[0]);
  const [format, setFormat] = useState<IconFormat>("html");
  const name = phosphorName(picked.name, weight);
  const code = iconCode({ name, base: picked.name, inner: picked.inner[weight], tags: [], categories: [], aliases: [] }, format, { size, color: colour }).trim();
  return (
    <div ref={box} className="bp-icons">
      <div className="bp-icons-set">
        <Segmented className="bp-weights" label="Weight" value={weight} onChange={wear} options={PHOSPHOR_WEIGHTS.map((w) => ({ value: w, label: WEIGHT_LABELS[w] }))} />
        <div className="bp-size">
          <span>Size</span>
          <Slider aria-label="Size" min={16} max={40} step={2} value={[size]} onValueChange={([n]) => setSize(n)} />
          <output>{size} px</output>
        </div>
        <div role="group" aria-label="Colour" className="bp-looks">
          {COLOURS.map(([c, label]) => (
            <button key={c} type="button" aria-pressed={c === colour} onClick={() => setColour(c)}>
              <i style={{ background: look.colors[c] ?? "var(--foreground)" }} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>
      <ul className="bp-wall" data-wave={wave ? (wave % 2 ? "odd" : "even") : undefined} style={{ color: look.colors[colour] }}>
        {icons.map((i, n) => (
          <li key={i.name} style={{ "--wide": (n % 10) + Math.floor(n / 10), "--slim": (n % 5) + Math.floor(n / 5) } as CSSProperties}>
            <button type="button" aria-pressed={i === picked} aria-label={i.name.replace(/-/g, " ")} onClick={() => setPicked(i)}>
              <Draw inner={i.inner[weight]} size={size} />
            </button>
          </li>
        ))}
      </ul>
      <div className="bp-picked">
        <div className="bp-picked-top">
          <span style={{ color: look.colors[colour] }}>
            <Draw key={name} inner={picked.inner[weight]} />
          </span>
          <b>{name}</b>
        </div>
        <Segmented label="Code for the icon" value={format} onChange={setFormat} options={FORMATS} />
        <CodeWindow file={format === "svg" ? `${name}.svg` : format === "blade" ? "page.blade.php" : "page.html"} code={code} copy="Copy the icon's code" />
        <p className="bp-needs">
          {format === "svg" ? (
            "This one is the whole drawing. It needs no other file."
          ) : (
            <>
              It draws from {SPRITE_FILE}, the file with the icons you use.{" "}
              {/* The Icons page puts a regular icon in the file at once. The other weights open there. */}
              <Link href={weight === "regular" ? `/icons?add=${name}` : `/icons#${name}`}>Make your icon file</Link>
            </>
          )}
        </p>
        <form
          className="bp-find"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
            // The Icons page reads the search from the address, so this opens it as a new page.
            location.assign(q ? `/icons#search=${encodeURIComponent(q)}` : "/icons");
          }}
        >
          <Search aria-hidden="true" />
          <input type="search" name="q" aria-label="Search all icons" placeholder="Search all 1,500+ icons" maxLength={60} />
          <button type="submit" aria-label="Search">
            <ArrowRight aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
