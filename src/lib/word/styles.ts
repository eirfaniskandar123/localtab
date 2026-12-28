/** Styles, lists and the theme of a Word file, worked out to the look of each paragraph and letter. */
import { type El, kid, kids, path } from "@/lib/sheet/xml";
import type { Edge, Edges, ParaProps, RunProps, TabStop, Underline } from "./model";

export const twips = (v: string | undefined, fallback = 0): number => {
  if (v === undefined) return fallback;
  const n = Number.parseFloat(v);
  if (!Number.isFinite(n)) return fallback;
  if (/pt$/.test(v)) return n;
  if (/in$/.test(v)) return n * 72;
  if (/cm$/.test(v)) return (n * 72) / 2.54;
  if (/mm$/.test(v)) return (n * 72) / 25.4;
  return n / 20;
};
export const on = (el: El | undefined): boolean | undefined => (el ? !/^(0|false|off|none)$/i.test(el.a.val ?? "1") : undefined);
const hex = (v: string | undefined) => (v && /^[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : undefined);

/** Settings as one place in the file gives them. Null means "turned off here". */
type Off<T> = { [K in keyof T]?: T[K] | null };
export interface RunSet extends Off<RunProps> {
  style?: string;
}
export interface ParaSet extends Off<Omit<ParaProps, "num" | "borders" | "line">> {
  line?: ParaProps["line"];
  num?: { id?: string; level?: number };
  borders?: Edges;
  hang?: boolean;
}

export interface Theme {
  fonts: Record<string, string>;
  /** Colour names of the theme, like accent1. */
  colors: Record<string, string>;
}

export function readTheme(x: El | undefined): Theme {
  const el = path(x, "themeElements");
  const colors: Record<string, string> = { dk1: "000000", lt1: "FFFFFF", dk2: "44546A", lt2: "E7E6E6", accent1: "4472C4", accent2: "ED7D31", accent3: "A5A5A5", accent4: "FFC000", accent5: "5B9BD5", accent6: "70AD47", hlink: "0563C1", folHlink: "954F72" };
  for (const c of kids(kid(el, "clrScheme"))) {
    const v = kids(c)[0];
    const h = hex(v?.a.lastClr) ?? hex(v?.a.val);
    if (h) colors[c.n] = h;
  }
  Object.assign(colors, { tx1: colors.dk1, bg1: colors.lt1, tx2: colors.dk2, bg2: colors.lt2 });
  const fonts: Record<string, string> = {};
  for (const [k, name] of [["major", "majorFont"], ["minor", "minorFont"]]) {
    const f = path(el, "fontScheme", name);
    fonts[k] = kid(f, "latin")?.a.typeface || "";
    fonts[`${k}East`] = kid(f, "ea")?.a.typeface || "";
  }
  return { fonts, colors };
}

const HIGHLIGHT: Record<string, string> = { yellow: "FFFF00", green: "00FF00", cyan: "00FFFF", magenta: "FF00FF", blue: "0000FF", red: "FF0000", darkBlue: "000080", darkCyan: "008080", darkGreen: "008000", darkMagenta: "800080", darkRed: "800000", darkYellow: "808000", darkGray: "808080", lightGray: "C0C0C0", black: "000000", white: "FFFFFF" };

/** The colour of a shaded area: its fill, mixed with its pattern. */
export function shade(el: El | undefined): string | null | undefined {
  if (!el) return undefined;
  const fill = hex(el.a.fill);
  const p = /^pct(\d+)$/.exec(el.a.val ?? "");
  if (el.a.val === "solid") return hex(el.a.color) ?? "000000";
  if (p) {
    const a = fill ?? "FFFFFF";
    const b = hex(el.a.color) ?? "000000";
    const part = Number(p[1]) / 100;
    return [0, 2, 4].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - part) + parseInt(b.slice(i, i + 2), 16) * part).toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  return fill ?? null;
}

const UNDER: Record<string, Underline> = { double: "double", thick: "thick", dotted: "dotted", dottedHeavy: "dotted", dash: "dash", dashedHeavy: "dash", dashLong: "dash", dashLongHeavy: "dash", dotDash: "dash", dashDotHeavy: "dash", dotDotDash: "dash", dashDotDotHeavy: "dash", wave: "wave", wavyHeavy: "wave", wavyDouble: "wave" };

export function readRun(r: El | undefined, theme: Theme): RunSet {
  const o: RunSet = {};
  for (const e of kids(r)) {
    const v = e.a.val;
    switch (e.n) {
      case "rStyle": o.style = v; break;
      case "rFonts": {
        const t = (k: string | undefined) => (k ? theme.fonts[(k.startsWith("major") ? "major" : "minor") + (/EastAsia/.test(k) ? "East" : "")] : "");
        const f = t(e.a.asciiTheme ?? e.a.hAnsiTheme) || (e.a.asciiTheme || e.a.hAnsiTheme ? "" : e.a.ascii ?? e.a.hAnsi);
        if (f) o.font = f;
        const east = t(e.a.eastAsiaTheme) || e.a.eastAsia;
        if (east) o.eastFont = east;
        break;
      }
      case "sz": o.size = Number(v) / 2 || undefined; break;
      case "b": o.bold = on(e); break;
      case "i": o.italic = on(e); break;
      case "caps": o.caps = on(e); break;
      case "smallCaps": o.smallCaps = on(e); break;
      case "vanish": o.hidden = on(e); break;
      case "strike": o.strike = on(e) ? "single" : null; break;
      case "dstrike": o.strike = on(e) ? "double" : null; break;
      case "u": o.underline = v === "none" ? null : v ? (UNDER[v] ?? "single") : undefined; break;
      case "color": o.color = hex(v) ?? null; break;
      case "highlight": o.back = HIGHLIGHT[v] ?? null; break;
      case "shd": if (o.back === undefined) o.back = shade(e); break;
      case "vertAlign": o.vert = v === "superscript" ? "super" : v === "subscript" ? "sub" : null; break;
      case "spacing": o.spacing = twips(v); break;
      case "position": o.raise = (Number(v) || 0) / 2; break;
      case "w": o.stretch = (Number.parseFloat(v) || 100) / 100; break;
      case "rtl": o.rtl = on(e); break;
    }
  }
  return o;
}

export function readEdge(e: El | undefined): Edge | undefined {
  if (!e) return undefined;
  const v = e.a.val ?? "single";
  const w = Math.max(0.25, (Number(e.a.sz) || 4) / 8);
  if (v === "nil" || v === "none") return { w: 0, style: "none" };
  const style: Edge["style"] = /double|triple|thinThick|thickThin/i.test(v) ? "double" : /dot/i.test(v) && !/dash/i.test(v) ? "dotted" : /dash/i.test(v) ? "dash" : "single";
  return { w, style, color: hex(e.a.color), space: Number(e.a.space) || 0 };
}
export function readEdges(b: El | undefined): Edges | undefined {
  if (!b) return undefined;
  const o: Edges = {};
  const get = (...n: string[]) => readEdge(n.map((x) => kid(b, x)).find(Boolean));
  for (const [k, e] of Object.entries({ top: get("top"), bottom: get("bottom"), left: get("left", "start"), right: get("right", "end"), insideH: get("insideH"), insideV: get("insideV"), between: get("between") })) if (e) o[k as keyof Edges] = e;
  return o;
}

export function readPara(p: El | undefined): ParaSet {
  const o: ParaSet = {};
  for (const e of kids(p)) {
    const v = e.a.val;
    switch (e.n) {
      case "pStyle": o.style = v; break;
      case "jc": o.align = v === "center" ? "center" : v === "right" || v === "end" ? "right" : /^(both|distribute|.*Kashida|thaiDistribute)$/.test(v) ? "justify" : "left"; break;
      case "ind": {
        const l = e.a.left ?? e.a.start;
        const r = e.a.right ?? e.a.end;
        if (l !== undefined) o.left = twips(l);
        if (r !== undefined) o.right = twips(r);
        if (e.a.hanging !== undefined) o.first = -twips(e.a.hanging);
        else if (e.a.firstLine !== undefined) o.first = twips(e.a.firstLine);
        break;
      }
      case "spacing": {
        if (e.a.before !== undefined) o.before = twips(e.a.before);
        if (e.a.after !== undefined) o.after = twips(e.a.after);
        // Hundredths of a line of 12 points.
        if (Number(e.a.beforeLines)) o.before = (Number(e.a.beforeLines) * 12) / 100;
        if (Number(e.a.afterLines)) o.after = (Number(e.a.afterLines) * 12) / 100;
        if (e.a.beforeAutospacing !== undefined) o.autoBefore = /^(1|true|on)$/.test(e.a.beforeAutospacing);
        if (e.a.afterAutospacing !== undefined) o.autoAfter = /^(1|true|on)$/.test(e.a.afterAutospacing);
        if (e.a.line !== undefined) {
          const rule = e.a.lineRule === "exact" || e.a.lineRule === "atLeast" ? e.a.lineRule : "auto";
          o.line = { rule, value: rule === "auto" ? (Number(e.a.line) || 240) / 240 : Math.abs(twips(e.a.line)) };
        }
        break;
      }
      case "contextualSpacing": o.contextual = on(e); break;
      case "keepNext": o.keepNext = on(e); break;
      case "keepLines": o.keepLines = on(e); break;
      case "pageBreakBefore": o.pageBreakBefore = on(e); break;
      case "widowControl": o.widow = on(e); break;
      case "bidi": o.rtl = on(e); break;
      case "outlineLvl": o.outline = Number(v) < 9 ? Number(v) + 1 : null; break;
      case "shd": o.back = shade(e); break;
      case "pBdr": o.borders = readEdges(e); break;
      case "numPr": {
        const id = kid(e, "numId")?.a.val;
        const lvl = kid(e, "ilvl")?.a.val;
        o.num = { ...(id !== undefined && { id }), ...(lvl !== undefined && { level: Number(lvl) }) };
        break;
      }
      case "tabs":
        o.tabs = kids(e, "tab").map((t): TabStop => ({ at: twips(t.a.pos), kind: v === "clear" || t.a.val === "clear" ? "clear" : t.a.val === "center" || t.a.val === "decimal" || t.a.val === "bar" ? t.a.val : t.a.val === "right" || t.a.val === "end" ? "right" : "left", ...(t.a.leader === "dot" || t.a.leader === "middleDot" ? { leader: "dot" as const } : t.a.leader === "hyphen" ? { leader: "hyphen" as const } : t.a.leader === "underscore" || t.a.leader === "heavy" ? { leader: "underscore" as const } : {}) }));
        break;
    }
  }
  return o;
}

function mergePara(to: ParaSet, from: ParaSet): ParaSet {
  const o = { ...to };
  for (const [k, v] of Object.entries(from)) {
    if (v === undefined) continue;
    if (k === "tabs") {
      const add = v as TabStop[];
      o.tabs = [...(o.tabs ?? []).filter((t) => !add.some((a) => Math.abs(a.at - t.at) < 0.6)), ...add.filter((t) => t.kind !== "clear")].sort((a, b) => a.at - b.at);
    } else if (k === "num") o.num = { ...o.num, ...(v as ParaSet["num"]) };
    else if (k === "borders") o.borders = { ...o.borders, ...(v as Edges) };
    else (o as Record<string, unknown>)[k] = v;
  }
  return o;
}
export function mergeRun(to: RunSet, from: RunSet): RunSet {
  const o = { ...to };
  for (const [k, v] of Object.entries(from)) if (v !== undefined && k !== "style") (o as Record<string, unknown>)[k] = v;
  return o;
}

/** Bold in a paragraph style and bold in a letter style cancel each other out, as in Word. */
const TOGGLES = ["bold", "italic", "caps", "smallCaps", "hidden"] as const;

export interface TableStyle {
  para: ParaSet;
  run: RunSet;
  borders?: Edges;
  cellEl?: El;
  /** Cell margins of the whole table. */
  tableEl?: El;
  parts: Map<string, { para: ParaSet; run: RunSet; cellEl?: El; borders?: Edges }>;
  bandRows: number;
  bandCols: number;
}

interface StyleDef {
  id: string;
  name: string;
  type: string;
  base?: string;
  para: ParaSet;
  run: RunSet;
  el: El;
}

export interface Level {
  start: number;
  format: string;
  text: string;
  suffix: "tab" | "space" | "none";
  align: "left" | "center" | "right";
  para: ParaSet;
  run: RunSet;
  legal?: boolean;
  restart?: number;
  style?: string;
}

export class Styles {
  private defs = new Map<string, StyleDef>();
  private defaultRun: RunSet;
  private defaultPara: ParaSet;
  defaultStyle = "";
  private defaultTable = "";
  private abstracts = new Map<string, { levels: Level[]; link?: string }>();
  private nums = new Map<string, { abstract: string; starts: Map<number, number>; levels: Map<number, Level> }>();

  constructor(
    styles: El | undefined,
    numbering: El | undefined,
    readonly theme: Theme,
  ) {
    this.defaultRun = readRun(path(styles, "docDefaults", "rPrDefault", "rPr"), theme);
    this.defaultPara = readPara(path(styles, "docDefaults", "pPrDefault", "pPr"));
    for (const s of kids(styles, "style")) {
      const id = s.a.styleId;
      const type = s.a.type ?? "paragraph";
      this.defs.set(id, { id, type, name: kid(s, "name")?.a.val ?? id, base: kid(s, "basedOn")?.a.val, para: { ...readPara(kid(s, "pPr")), style: undefined }, run: readRun(kid(s, "rPr"), theme), el: s });
      if (/^(1|true|on)$/.test(s.a.default ?? "")) {
        if (type === "paragraph") this.defaultStyle = id;
        if (type === "table") this.defaultTable = id;
      }
    }
    const level = (l: El): Level => {
      const suff = kid(l, "suff")?.a.val;
      const jc = kid(l, "lvlJc")?.a.val;
      const restart = kid(l, "lvlRestart")?.a.val;
      return {
        start: Number(kid(l, "start")?.a.val ?? 0),
        format: kid(l, "numFmt")?.a.val ?? "decimal",
        text: kid(l, "lvlText")?.a.val ?? "",
        suffix: suff === "space" ? "space" : suff === "nothing" ? "none" : "tab",
        align: jc === "center" ? "center" : jc === "right" || jc === "end" ? "right" : "left",
        para: readPara(kid(l, "pPr")),
        run: readRun(kid(l, "rPr"), theme),
        legal: on(kid(l, "isLgl")),
        ...(restart !== undefined && { restart: Number(restart) }),
        style: kid(l, "pStyle")?.a.val,
      };
    };
    for (const a of kids(numbering, "abstractNum")) {
      const levels: Level[] = [];
      for (const l of kids(a, "lvl")) levels[Number(l.a.ilvl)] = level(l);
      this.abstracts.set(a.a.abstractNumId, { levels, link: kid(a, "numStyleLink")?.a.val });
    }
    for (const n of kids(numbering, "num")) {
      const starts = new Map<number, number>();
      const levels = new Map<number, Level>();
      for (const o of kids(n, "lvlOverride")) {
        const s = kid(o, "startOverride")?.a.val;
        if (s !== undefined) starts.set(Number(o.a.ilvl), Number(s));
        const l = kid(o, "lvl");
        if (l) levels.set(Number(o.a.ilvl), level(l));
      }
      this.nums.set(n.a.numId, { abstract: kid(n, "abstractNumId")?.a.val ?? "", starts, levels });
    }
  }

  name(id: string | undefined): string {
    return (id && this.defs.get(id)?.name) || "";
  }

  /** A style with the ones it builds on, the oldest first. */
  private chain(id: string | undefined, type: string): StyleDef[] {
    const out: StyleDef[] = [];
    for (let d = id ? this.defs.get(id) : undefined; d && out.length < 20 && !out.includes(d); d = d.base ? this.defs.get(d.base) : undefined) if (d.type === type || type === "") out.unshift(d);
    return out;
  }

  private abstractOf(numId: string): { key: string; levels: Level[] } | null {
    const n = this.nums.get(numId);
    if (!n) return null;
    let key = n.abstract;
    let a = this.abstracts.get(key);
    // A list style keeps its levels in another list.
    if (a?.link && !a.levels.length) {
      const id = this.defs.get(a.link)?.para.num?.id;
      const other = id ? this.nums.get(id) : undefined;
      if (other) {
        key = other.abstract;
        a = this.abstracts.get(key);
      }
    }
    return a ? { key, levels: a.levels } : null;
  }

  level(numId: string, i: number): Level | null {
    return this.nums.get(numId)?.levels.get(i) ?? this.abstractOf(numId)?.levels[i] ?? null;
  }

  /** The look of a paragraph, and the settings its letters start from. */
  para(direct: ParaSet, table?: { para: ParaSet; run: RunSet }): { props: ParaProps; run: RunSet } {
    const id = direct.style && this.defs.has(direct.style) ? direct.style : this.defaultStyle;
    let p: ParaSet = { ...this.defaultPara };
    let r: RunSet = { ...this.defaultRun };
    if (table) {
      p = mergePara(p, table.para);
      r = mergeRun(r, table.run);
    }
    const seen: Partial<Record<(typeof TOGGLES)[number], boolean>> = {};
    for (const d of this.chain(id, "paragraph")) {
      if (d.para.num) {
        const num = { ...p.num, ...d.para.num };
        // A list named in a style: the style's place in the list may be told by the list instead.
        if (num.id && d.para.num.level === undefined) {
          const at = this.abstractOf(num.id)?.levels.findIndex((l) => l?.style === d.id) ?? -1;
          if (at >= 0) num.level = at;
        }
        const l = num.id && num.id !== "0" ? this.level(num.id, num.level ?? 0) : null;
        if (l) p = mergePara(p, l.para);
        p = mergePara(p, { ...d.para, num });
      } else p = mergePara(p, d.para);
      r = mergeRun(r, d.run);
      for (const t of TOGGLES) if (d.run[t] !== undefined && d.run[t] !== null) seen[t] = d.run[t] as boolean;
    }
    if (direct.num) {
      const num = { ...p.num, ...direct.num };
      const l = num.id && num.id !== "0" ? this.level(num.id, num.level ?? 0) : null;
      if (l) p = mergePara(p, l.para);
      else if (num.id === "0" && p.num?.id) p = { ...p, left: 0, first: 0 };
    }
    p = mergePara(p, direct);
    const props: ParaProps = {
      align: p.align ?? "left",
      left: p.left ?? 0,
      right: p.right ?? 0,
      first: p.first ?? 0,
      before: p.before ?? 0,
      after: p.after ?? 0,
      line: p.line ?? { rule: "auto", value: 1 },
      widow: p.widow ?? true,
      tabs: p.tabs ?? [],
      style: id,
      ...(p.contextual && { contextual: true }),
      ...(p.keepNext && { keepNext: true }),
      ...(p.keepLines && { keepLines: true }),
      ...(p.pageBreakBefore && { pageBreakBefore: true }),
      ...(p.rtl && { rtl: true }),
      ...(p.back && { back: p.back }),
      ...(p.outline && { outline: p.outline }),
      ...(p.borders && { borders: p.borders }),
      ...(p.num?.id && p.num.id !== "0" && this.nums.has(p.num.id) && { num: { id: p.num.id, level: p.num.level ?? 0 } }),
    };
    return { props, run: r };
  }

  /** The look of letters: the paragraph's, then a letter style, then the letters' own. */
  run(base: RunSet, direct: RunSet): RunProps {
    let r = base;
    const chain = this.chain(direct.style, "character");
    if (chain.length) {
      let c: RunSet = {};
      for (const d of chain) c = mergeRun(c, d.run);
      const next = mergeRun(r, c);
      for (const t of TOGGLES) if (c[t] && base[t]) next[t] = false;
      r = next;
    }
    r = mergeRun(r, direct);
    return finish(r);
  }

  table(id: string | undefined): TableStyle {
    const out: TableStyle = { para: {}, run: {}, parts: new Map(), bandRows: 1, bandCols: 1 };
    for (const d of this.chain(id ?? this.defaultTable, "table")) {
      const t = kid(d.el, "tblPr");
      out.para = mergePara(out.para, d.para);
      out.run = mergeRun(out.run, d.run);
      const b = readEdges(kid(t, "tblBorders"));
      if (b) out.borders = { ...out.borders, ...b };
      if (kid(t, "tblCellMar")) out.tableEl = kid(t, "tblCellMar");
      if (kid(d.el, "tcPr")) out.cellEl = kid(d.el, "tcPr");
      out.bandRows = Number(kid(t, "tblStyleRowBandSize")?.a.val ?? out.bandRows) || 1;
      out.bandCols = Number(kid(t, "tblStyleColBandSize")?.a.val ?? out.bandCols) || 1;
      for (const c of kids(d.el, "tblStylePr")) {
        const old = out.parts.get(c.a.type);
        const cb = readEdges(path(c, "tcPr", "tcBorders")) ?? readEdges(path(c, "tblPr", "tblBorders"));
        out.parts.set(c.a.type, {
          para: mergePara(old?.para ?? {}, readPara(kid(c, "pPr"))),
          run: mergeRun(old?.run ?? {}, readRun(kid(c, "rPr"), this.theme)),
          cellEl: kid(c, "tcPr") ?? old?.cellEl,
          borders: cb ? { ...old?.borders, ...cb } : old?.borders,
        });
      }
    }
    return out;
  }

  /** Numbers for the lists, counted through the document. */
  counter() {
    const counts = new Map<string, number[]>();
    const begun = new Set<string>();
    return (numId: string, i: number): { level: Level; text: string } | null => {
      const a = this.abstractOf(numId);
      const level = this.level(numId, i);
      if (!a || !level) return null;
      let c = counts.get(a.key);
      if (!c) counts.set(a.key, (c = []));
      const n = this.nums.get(numId)!;
      // A list told to begin at a number does so for the levels it uses itself; higher levels go on counting.
      const begin = n.starts.get(i);
      if (begin !== undefined && !begun.has(`${numId} ${i}`)) {
        begun.add(`${numId} ${i}`);
        c[i] = begin - 1;
      }
      c[i] = (c[i] ?? level.start - 1) + 1;
      for (let j = 0; j < i; j++) c[j] ??= a.levels[j]?.start ?? 1;
      for (let j = i + 1; j < 9; j++) {
        const r = this.level(numId, j)?.restart;
        if (r === 0 || (r !== undefined && i >= r)) continue;
        delete c[j];
      }
      if (level.format === "bullet") return { level, text: level.text };
      const text = level.text.replace(/%([1-9])/g, (_, d: string) => {
        const j = Number(d) - 1;
        const l = this.level(numId, j);
        return formatNumber(c[j] ?? l?.start ?? 1, level.legal ? "decimal" : (l?.format ?? "decimal"));
      });
      return { level, text: level.format === "none" ? text.replace(/%\d/g, "") : text };
    };
  }
}

export function finish(r: RunSet): RunProps {
  const o: RunProps = { font: r.font || "Times New Roman", size: r.size || 10, bold: !!r.bold, italic: !!r.italic };
  for (const k of ["eastFont", "underline", "strike", "color", "back", "caps", "smallCaps", "vert", "hidden", "spacing", "raise", "stretch", "rtl"] as const) if (r[k]) (o as unknown as Record<string, unknown>)[k] = r[k];
  return o;
}

const ROMAN: [number, string][] = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

export function formatNumber(n: number, format = "decimal"): string {
  switch (format) {
    case "none": return "";
    case "decimalZero": return String(n).padStart(2, "0");
    case "numberInDash": return `- ${n} -`;
    case "lowerRoman":
    case "upperRoman": {
      let s = "";
      let left = Math.min(n, 5000);
      for (const [v, r] of ROMAN) while (left >= v) { s += r; left -= v; }
      return format === "upperRoman" ? s.toUpperCase() : s;
    }
    case "lowerLetter":
    case "upperLetter": {
      if (n < 1) return "";
      const s = String.fromCharCode(97 + ((n - 1) % 26)).repeat(Math.min(20, Math.floor((n - 1) / 26) + 1));
      return format === "upperLetter" ? s.toUpperCase() : s;
    }
    case "ordinal": return `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
    case "cardinalText":
    case "ordinalText": {
      const w = n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "") : String(n);
      return w ? w[0].toUpperCase() + w.slice(1) : String(n);
    }
    case "chicago": return n < 1 ? "" : "*†‡§"[(n - 1) % 4].repeat(Math.floor((n - 1) / 4) + 1);
    case "decimalEnclosedCircle": return n >= 1 && n <= 20 ? String.fromCodePoint(0x245f + n) : String(n);
    default: return String(n);
  }
}
