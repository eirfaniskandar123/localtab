import { clampChroma, formatHex } from "culori";
import { SHADES, type Shade } from "@/lib/ui-theme/settings";

/**
 * The colours of the colour library, made here in OKLCH. Every family has the same lightness steps, so 600 of one colour is
 * about as dark as 600 of another. Yellow and its neighbours are only themselves when they are light, so `lift` raises their
 * middle shades. `to` is the hue the dark shades lean to: dark yellow turns brown, not green.
 */
export interface Family {
  id: string;
  name: string;
  shades: Record<Shade, string>;
}

const L: Record<Shade, number> = { 50: 0.977, 100: 0.948, 200: 0.897, 300: 0.822, 400: 0.725, 500: 0.64, 600: 0.555, 700: 0.475, 800: 0.402, 900: 0.342, 950: 0.252 };
/** How much of the colour's strength each shade keeps, how much of the lift it gets, and how far it leans. */
const C: Record<Shade, number> = { 50: 0.08, 100: 0.18, 200: 0.36, 300: 0.62, 400: 0.88, 500: 1, 600: 1, 700: 0.9, 800: 0.76, 900: 0.62, 950: 0.46 };
const UP: Record<Shade, number> = { 50: 0.05, 100: 0.12, 200: 0.25, 300: 0.45, 400: 0.8, 500: 1, 600: 0.7, 700: 0.35, 800: 0.2, 900: 0.12, 950: 0.05 };
const LEAN: Record<Shade, number> = { 50: 0, 100: 0, 200: 0, 300: 0, 400: 0.08, 500: 0.2, 600: 0.45, 700: 0.65, 800: 0.8, 900: 0.92, 950: 1 };

type Recipe = [id: string, name: string, hue: number, chroma: number, lift?: number, to?: number];

const COLOURS: Recipe[] = [
  ["red", "Red", 26, 0.23],
  ["orange", "Orange", 48, 0.2, 0.06, 40],
  ["amber", "Amber", 72, 0.18, 0.13, 52],
  ["yellow", "Yellow", 94, 0.18, 0.17, 62],
  ["lime", "Lime", 126, 0.21, 0.12, 132],
  ["green", "Green", 148, 0.19, 0.06, 152],
  ["emerald", "Emerald", 164, 0.155, 0.05, 168],
  ["teal", "Teal", 184, 0.13, 0.05, 190],
  ["cyan", "Cyan", 212, 0.135, 0.06, 224],
  ["sky", "Sky", 236, 0.155, 0.05, 242],
  ["blue", "Blue", 259, 0.21],
  ["indigo", "Indigo", 276, 0.22],
  ["violet", "Violet", 292, 0.24],
  ["purple", "Purple", 306, 0.25],
  ["magenta", "Magenta", 324, 0.25, 0.02],
  ["pink", "Pink", 354, 0.23, 0.01],
  ["rose", "Rose", 14, 0.225],
  ["brown", "Brown", 55, 0.085, 0, 45],
];
const GREYS: Recipe[] = [
  ["grey", "Grey", 0, 0],
  ["cool-grey", "Cool grey", 258, 0.032],
  ["warm-grey", "Warm grey", 65, 0.014],
  ["green-grey", "Green grey", 155, 0.018],
];

function make([id, name, hue, chroma, lift = 0, to = hue]: Recipe): Family {
  const shades = {} as Record<Shade, string>;
  for (const s of SHADES) shades[s] = formatHex(clampChroma({ mode: "oklch", l: L[s] + lift * UP[s], c: chroma * C[s], h: hue + (to - hue) * LEAN[s] }, "oklch"));
  return { id, name, shades };
}

export const COLOUR_FAMILIES: Family[] = COLOURS.map(make);
export const GREY_FAMILIES: Family[] = GREYS.map(make);
