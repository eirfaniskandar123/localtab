import { converter, parse } from "culori";
import { SHADES, type Shade } from "@/lib/ui-theme/settings";

export const CODE_KINDS = ["hex", "rgb", "hsl", "oklch"] as const;
export type CodeKind = (typeof CODE_KINDS)[number];

const toHsl = converter("hsl");
const toOklch = converter("oklch");
const to = (n: number, places: number) => String(Number(n.toFixed(places)));

/** A colour as CSS, in the way of writing you picked. */
export function codeOf(hex: string, kind: CodeKind): string {
  if (kind === "hex") return hex;
  if (kind === "rgb") return `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
  const c = parse(hex)!;
  if (kind === "hsl") {
    const { h = 0, s, l } = toHsl(c)!;
    return `hsl(${Math.round(h) % 360}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
  }
  const { l, c: chroma, h = 0 } = toOklch(c)!;
  // A grey has no hue: what is left of one is rounding.
  return chroma < 0.0005 ? `oklch(${to(l, 3)} 0 0)` : `oklch(${to(l, 3)} ${to(chroma, 3)} ${to(h, 1)})`;
}

/** All eleven shades as CSS variables, one per line. */
export const variablesOf = (id: string, shades: Record<Shade, string>, kind: CodeKind) => SHADES.map((s) => `--${id}-${s}: ${codeOf(shades[s], kind)};`).join("\n");
