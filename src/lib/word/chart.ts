/** Charts of a Word file, drawn from the numbers saved with them: columns, bars, lines, areas, pies and dots. */
import { formatNumber } from "@/lib/sheet/numfmt";
import { type El, findAll, kid, kids, textOf } from "@/lib/sheet/xml";
import { drawColor } from "./drawing";
import type { Block, Part, RunProps } from "./model";
import type { Theme } from "./styles";

interface Series {
  name: string;
  cats: string[];
  xs: number[];
  vals: (number | undefined)[];
  color: string;
  points: Map<number, string>;
  format: string;
  labels?: { value: boolean; percent: boolean; name: boolean };
  marker: boolean;
  line: boolean;
  width: number;
}
type Kind = "bar" | "col" | "line" | "area" | "pie" | "scatter";
interface Plot {
  kind: Kind;
  stack: "" | "stacked" | "percent";
  series: Series[];
  gap: number;
  overlap: number;
  hole: number;
  second: boolean;
}

const val = (el: El | undefined, n: string) => kid(el, n)?.a.val;
const GREY = "595959";
const RULE = "D9D9D9";

function cache(el: El | undefined): { text: string[]; nums: (number | undefined)[]; format: string } {
  const c = findAll(el, "strCache")[0] ?? findAll(el, "numCache")[0] ?? findAll(el, "strLit")[0] ?? findAll(el, "numLit")[0] ?? findAll(el, "lvl")[0];
  const format = textOf(kid(c, "formatCode")) || "General";
  const n = Math.min(4000, Number(val(c, "ptCount")) || kids(c, "pt").length);
  const text = new Array<string>(n).fill("");
  const nums = new Array<number | undefined>(n).fill(undefined);
  for (const p of kids(c, "pt")) {
    const i = Number(p.a.idx);
    if (!(i < n)) continue;
    const v = textOf(kid(p, "v"));
    const x = Number(v);
    text[i] = c?.n === "numCache" && Number.isFinite(x) ? formatNumber(x, format).text : v;
    if (v !== "" && Number.isFinite(x)) nums[i] = x;
  }
  return { text, nums, format };
}

const solid = (el: El | undefined, theme: Theme) => (kid(el, "solidFill") ? drawColor(kid(el, "solidFill"), theme) : kid(el, "gradFill") ? drawColor(kids(kid(kid(el, "gradFill"), "gsLst"), "gs")[0], theme) : undefined);

/** A round step for an axis, with about `n` steps. */
function ticks(lo: number, hi: number, n: number): { lo: number; hi: number; step: number } {
  if (lo === hi) hi = lo + 1;
  const raw = (hi - lo) / Math.max(1, n);
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw * 0.999)!;
  return { lo: Math.floor(lo / step + 1e-9) * step, hi: Math.ceil(hi / step - 1e-9) * step, step };
}

export function chartParts(space: El | undefined, w: number, h: number, theme: Theme): Part[] | null {
  const chart = kid(space, "chart");
  const area = kid(chart, "plotArea");
  if (!area) return null;
  const plots: Plot[] = [];
  const secondary = new Set(kids(area, "valAx").filter((a) => val(a, "crosses") === "max").map((a) => val(a, "axId")));
  let count = 0;
  for (const p of kids(area)) {
    const m = /^(bar|line|area|pie|doughnut|scatter|ofPie|bubble)(3D)?Chart$/.exec(p.n);
    if (!m) {
      if (/Chart$/.test(p.n)) return null;
      continue;
    }
    const kind: Kind = m[1] === "bar" ? (val(p, "barDir") === "bar" ? "bar" : "col") : m[1] === "doughnut" || m[1] === "ofPie" ? "pie" : m[1] === "bubble" ? "scatter" : (m[1] as Kind);
    const group = val(p, "grouping");
    const lineOf = val(p, "scatterStyle");
    const series = kids(p, "ser").map((s): Series => {
      const i = Number(val(s, "idx") ?? count);
      count++;
      const sp = kid(s, "spPr");
      const ln = kid(sp, "ln");
      const auto = theme.colors[`accent${(i % 6) + 1}`] ?? "4472C4";
      const isLine = kind === "line" || kind === "scatter";
      const v = cache(kid(s, "val") ?? kid(s, "yVal"));
      const c = cache(kid(s, "cat") ?? kid(s, "xVal"));
      const mark = kid(s, "marker");
      const dl = kid(s, "dLbls") ?? kid(p, "dLbls");
      const color = (isLine ? (solid(ln, theme) ?? solid(kid(mark, "spPr"), theme)) : solid(sp, theme)) ?? auto;
      const points = new Map(kids(s, "dPt").map((d) => [Number(val(d, "idx")), solid(kid(d, "spPr"), theme) ?? ""] as [number, string]).filter((x) => x[1]));
      const on = (n: string) => val(dl, n) === "1" || val(dl, n) === "true";
      return {
        name: textOf(findAll(kid(s, "tx"), "v")[0]) || `Series ${i + 1}`,
        cats: c.text,
        xs: c.nums.map((x, k) => x ?? k + 1),
        vals: v.nums,
        color,
        points,
        format: v.format,
        ...(dl && val(dl, "delete") !== "1" && (on("showVal") || on("showPercent") || on("showCatName")) && { labels: { value: on("showVal"), percent: on("showPercent"), name: on("showCatName") } }),
        marker: isLine && (mark ? val(mark, "symbol") !== "none" : kind === "scatter"),
        line: kind === "line" || (kind === "scatter" && !kid(ln, "noFill") && lineOf !== "marker"),
        width: Math.min(3, (Number(ln?.a.w) || (isLine ? 28575 : 9525)) / 12700),
      };
    });
    plots.push({ kind, stack: group === "stacked" ? "stacked" : group === "percentStacked" ? "percent" : "", series, gap: Number(val(p, "gapWidth") ?? 150) / 100, overlap: Number(val(p, "overlap") ?? 0) / 100, hole: m[1] === "doughnut" ? Number(val(p, "holeSize") ?? 50) / 100 : 0, second: kids(p, "axId").some((a) => secondary.has(a.a.val)) });
  }
  const all = plots.flatMap((p) => p.series);
  if (!all.length || !all.some((s) => s.vals.some((v) => v !== undefined))) return null;

  const out: Part[] = [];
  const tx = kid(space, "txPr");
  const size = (Number(findAll(tx, "defRPr")[0]?.a.sz) || 900) / 100;
  const font = theme.fonts.minor || "Calibri";
  const props = (z: number, more: Partial<RunProps> = {}): RunProps => ({ font, size: z, bold: false, italic: false, color: GREY, ...more });
  const label = (text: string, x: number, y: number, lw: number, align: "left" | "center" | "right", z = size, more: Partial<RunProps> = {}, turn?: number) => {
    const r = props(z, more);
    const blocks: Block[] = [{ t: "p", props: { align, left: 0, right: 0, first: 0, before: 0, after: 0, line: { rule: "auto", value: 1 }, widow: false, tabs: [], style: "" }, items: [{ t: "text", text, props: r }], mark: r }];
    out.push({ x, y: y - z * 0.65, w: lw, h: z * 1.3, ...(turn && { turn }), shape: { kind: "rect", text: { blocks, inset: [0, 0, 0, 0], anchor: "center" } } });
  };
  const line = (x0: number, y0: number, x1: number, y1: number, color: string, lw = 0.75) => out.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, shape: { kind: "path", path: [["M", 0, 0], ["L", 1, 1]], stroke: { color, w: lw } } });
  const box = (x: number, y: number, bw: number, bh: number, fill?: string, stroke?: string) => out.push({ x, y, w: bw, h: bh, shape: { kind: "rect", ...(fill && { fill }), ...(stroke && { stroke: { color: stroke, w: 0.75 } }) } });
  /** An outline given in points. */
  const poly = (pts: [number, number][], o: { fill?: string; stroke?: string; w?: number; close?: boolean }) => out.push({ x: 0, y: 0, w, h, shape: { kind: "path", path: [...pts.map(([x, y], i) => [i ? "L" : "M", x / w, y / h]), ...(o.close ? [["Z"]] : [])], ...(o.fill && { fill: o.fill }), ...(o.stroke && { stroke: { color: o.stroke, w: o.w ?? 0.75 } }) } });
  const wide = (s: string, z = size) => [...s].length * z * 0.52;

  // The frame, the title and the legend.
  const own = kid(space, "spPr");
  const frame = kid(kid(own, "ln"), "noFill") ? undefined : (solid(kid(own, "ln"), theme) ?? (own ? undefined : RULE));
  box(0, 0, w, h, kid(own, "noFill") ? undefined : (solid(own, theme) ?? "FFFFFF"), frame);
  let [top, right, bottom, left] = [size, size, size * 0.8, size];
  const title = kid(chart, "title");
  const auto = val(chart, "autoTitleDeleted") !== "1";
  if (title || (auto && all.length === 1 && plots[0].kind === "pie")) {
    const text = findAll(kid(title, "tx"), "t").map(textOf).join("") || (all.length === 1 ? all[0].name : "Chart Title");
    const z = (Number(findAll(title, "rPr")[0]?.a.sz ?? findAll(title, "defRPr")[0]?.a.sz) || 1400) / 100;
    label(text, 0, top + z * 0.6, w, "center", z, { bold: findAll(title, "defRPr")[0]?.a.b === "1" });
    top += z * 1.7;
  }
  const pie = plots.length === 1 && plots[0].kind === "pie";
  const legend = kid(chart, "legend");
  if (legend) {
    const names = pie ? all[0].vals.map((_, i) => ({ name: all[0].cats[i] || String(i + 1), color: all[0].points.get(i) ?? theme.colors[`accent${(i % 6) + 1}`], line: false })) : all.map((s) => ({ name: s.name, color: s.color, line: s.line && !s.marker }));
    const at = val(legend, "legendPos") ?? "r";
    const key = (x: number, y: number, n: (typeof names)[number]) => {
      if (n.line) line(x, y, x + size, y, n.color, 2);
      else box(x + size * 0.25, y - size * 0.28, size * 0.55, size * 0.55, n.color);
      label(n.name, x + size * 1.15, y, wide(n.name) + size * 2, "left");
    };
    if (at === "b" || at === "t") {
      const rows: (typeof names)[] = [[]];
      let used = 0;
      for (const n of names) {
        const need = wide(n.name) + size * 2;
        if (used + need > w - size * 2 && rows.at(-1)!.length) {
          rows.push([]);
          used = 0;
        }
        rows.at(-1)!.push(n);
        used += need;
      }
      const y0 = at === "t" ? top + size * 0.6 : h - bottom - (rows.length - 1) * size * 1.5 - size * 0.6;
      rows.forEach((r, i) => {
        let x = (w - r.reduce((a, n) => a + wide(n.name) + size * 2, 0)) / 2;
        for (const n of r) {
          key(x, y0 + i * size * 1.5, n);
          x += wide(n.name) + size * 2;
        }
      });
      if (at === "t") top += rows.length * size * 1.5 + size * 0.5;
      else bottom += rows.length * size * 1.5 + size * 0.5;
    } else {
      const lw = Math.min(w * 0.4, Math.max(...names.map((n) => wide(n.name))) + size * 2);
      const x = at === "l" ? left : w - right - lw + size * 0.4;
      const y0 = top + Math.max(0, (h - top - bottom - names.length * size * 1.6) / 2) + size * 0.8;
      names.forEach((n, i) => y0 + i * size * 1.6 < h - size && key(x, y0 + i * size * 1.6, n));
      if (at === "l") left += lw + size * 0.5;
      else right += lw + size * 0.5;
    }
  }

  if (pie) {
    const p = plots[0];
    const s = p.series[0];
    const sum = s.vals.reduce<number>((a, v) => a + Math.max(0, v ?? 0), 0) || 1;
    const r = Math.max(4, Math.min(w - left - right, h - top - bottom) / 2 - size * 0.4);
    const [cx, cy] = [left + (w - left - right) / 2, top + (h - top - bottom) / 2];
    let a = ((Number(val(kids(area).find((k) => /(pie|doughnut|pie3D)/i.test(k.n)), "firstSliceAng")) || 0) * Math.PI) / 180;
    s.vals.forEach((v, i) => {
      if (!v || v < 0) return;
      const b = a + (v / sum) * Math.PI * 2;
      const n = Math.max(2, Math.ceil(((b - a) * r) / 1.5));
      const arc = (rad: number) => Array.from({ length: n + 1 }, (_, k): [number, number] => [cx + Math.sin(a + ((b - a) * k) / n) * rad, cy - Math.cos(a + ((b - a) * k) / n) * rad]);
      poly([...arc(r), ...(p.hole ? arc(r * p.hole).reverse() : ([[cx, cy]] as [number, number][]))], { fill: s.points.get(i) ?? theme.colors[`accent${(i % 6) + 1}`], stroke: "FFFFFF", w: 1, close: true });
      if (s.labels) {
        const text = [s.labels.name && s.cats[i], s.labels.value && formatNumber(v, s.format).text, s.labels.percent && `${Math.round((v / sum) * 100)}%`].filter(Boolean).join(", ");
        const m = (a + b) / 2;
        const rr = p.hole ? (r * (1 + p.hole)) / 2 : r * 0.68;
        label(text, cx + Math.sin(m) * rr - 40, cy - Math.cos(m) * rr, 80, "center", size, { color: "FFFFFF" });
      }
      a = b;
    });
    return out;
  }

  // Axes: one for the values at each side, and one for the names.
  const valAxes = kids(area, "valAx");
  const mains = (second: boolean) => plots.filter((p) => p.second === second);
  const flat = plots[0].kind === "bar";
  const dots = plots[0].kind === "scatter";
  const n = Math.max(1, ...all.map((s) => Math.max(s.vals.length, s.cats.length)));
  const range = (ps: Plot[]) => {
    let [lo, hi] = [Infinity, -Infinity];
    for (const p of ps)
      if (p.stack) {
        for (let i = 0; i < n; i++) {
          const vs = p.series.map((s) => s.vals[i] ?? 0);
          const [up, dn] = [vs.filter((v) => v > 0).reduce((x, y) => x + y, 0), vs.filter((v) => v < 0).reduce((x, y) => x + y, 0)];
          if (p.stack === "percent") {
            lo = Math.min(lo, dn < 0 ? -1 : 0);
            hi = Math.max(hi, 1);
          } else {
            lo = Math.min(lo, dn);
            hi = Math.max(hi, up);
          }
        }
      } else for (const s of p.series) for (const v of s.vals) if (v !== undefined) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return [lo, hi];
  };
  const axis = (ps: Plot[], el: El | undefined, len: number) => {
    let [lo, hi] = range(ps);
    const [a, b] = [Number(val(kid(el, "scaling"), "min") ?? NaN), Number(val(kid(el, "scaling"), "max") ?? NaN)];
    const pct = ps.some((p) => p.stack === "percent");
    // Values close together don't need to start at 0, except where a length shows them.
    if (lo > 0 && (ps.some((p) => p.kind === "bar" || p.kind === "col" || p.kind === "area") || lo < hi * 0.83)) lo = 0;
    if (hi < 0) hi = 0;
    if (!pct) { if (hi > 0) hi += (hi - lo) * 0.05; if (lo < 0) lo -= (hi - lo) * 0.05; }
    const t = ticks(Number.isFinite(a) ? a : lo, Number.isFinite(b) ? b : hi, Math.max(2, Math.min(10, Math.floor(len / (size * 2.6)))));
    const step = Number(val(el, "majorUnit")) || t.step;
    const from = Number.isFinite(a) ? a : t.lo;
    const to = Number.isFinite(b) ? b : pct ? 1 : t.hi;
    const f = kid(el, "numFmt")?.a;
    const format = pct ? "0%" : f && f.sourceLinked !== "1" && f.formatCode ? f.formatCode : (ps[0]?.series[0]?.format ?? "General");
    const marks: number[] = [];
    for (let v = from; v <= to + step * 1e-6 && marks.length < 60; v += step) marks.push(Math.abs(v) < step * 1e-9 ? 0 : Number(v.toPrecision(12)));
    return { from, to, marks, text: (v: number) => formatNumber(v, format).text, shown: val(el, "delete") !== "1" && val(el, "tickLblPos") !== "none", grid: !!kid(el, "majorGridlines"), at: (v: number) => (Math.max(from, Math.min(to, v)) - from) / (to - from || 1) };
  };
  const yEls = dots ? valAxes.filter((a) => /^[lr]$/.test(val(a, "axPos") ?? "")) : valAxes;
  const main = yEls.find((a) => val(a, "crosses") !== "max") ?? yEls[0];
  const other = yEls.find((a) => a !== main && val(a, "crosses") === "max");
  const catEl = dots ? valAxes.find((a) => /^[bt]$/.test(val(a, "axPos") ?? "")) : (kid(area, "catAx") ?? kid(area, "dateAx"));
  const titleOf = (el: El | undefined) => findAll(kid(kid(el, "title"), "tx"), "t").map(textOf).join("");
  const cats = all.find((s) => s.cats.some(Boolean))?.cats ?? [];
  const names = Array.from({ length: n }, (_, i) => cats[i] ?? String(i + 1));
  const catShown = val(catEl, "delete") !== "1" && val(catEl, "tickLblPos") !== "none";
  for (const [el, side] of [[flat ? catEl : main, "l"], [flat ? main : catEl, "b"], [other, "r"]] as const) {
    const t = titleOf(el);
    if (!t) continue;
    if (side === "b") {
      label(t, left, h - bottom - size * 0.5, w - left - right, "center");
      bottom += size * 1.7;
    } else {
      const len = h - top - bottom;
      label(t, (side === "l" ? left + size * 0.4 : w - right - size * 0.4) - len / 2, top + len / 2, len, "center", size, {}, side === "l" ? 270 : 90);
      if (side === "l") left += size * 1.7;
      else right += size * 1.7;
    }
  }
  const rough = h - top - bottom - size * 2;
  const Y = axis(mains(false).length ? mains(false) : plots, main, flat ? w - left - right : rough);
  const Y2 = other && mains(true).length ? axis(mains(true), other, rough) : null;
  const yText = Y.shown ? Math.max(...Y.marks.map((v) => wide(Y.text(v)))) + size * 0.7 : 0;
  if (flat) {
    if (catShown) left += Math.min(w * 0.35, Math.max(...names.map((s) => wide(s)))) + size * 0.7;
    if (Y.shown) bottom += size * 1.6;
  } else {
    left += yText;
    if (Y2?.shown) right += Math.max(...Y2.marks.map((v) => wide(Y2.text(v)))) + size * 0.7;
  }
  const pw = Math.max(10, w - left - right);
  let tilt = false;
  if (!flat && catShown) {
    tilt = !dots && Math.max(...names.map((s) => wide(s))) > (pw / n) * 1.8 && n < 40 && names.some((s) => !s.includes(" "));
    bottom += tilt ? Math.min(h * 0.3, Math.max(...names.map((s) => wide(s))) * 0.72 + size) : size * 1.6;
  }
  const ph = Math.max(10, h - top - bottom);
  const X = dots ? (() => {
    const xs = all.flatMap((s) => s.xs.filter((_, i) => s.vals[i] !== undefined));
    const [lo, hi] = [Math.min(...xs), Math.max(...xs)];
    const a = Number(val(kid(catEl, "scaling"), "min") ?? NaN);
    const b = Number(val(kid(catEl, "scaling"), "max") ?? NaN);
    const t = ticks(Number.isFinite(a) ? a : lo > 0 && lo < hi * 0.83 ? 0 : lo, Number.isFinite(b) ? b : hi + (hi - lo) * 0.05, Math.max(2, Math.floor(pw / (size * 5))));
    return { ...t, at: (v: number) => (v - t.lo) / (t.hi - t.lo || 1) };
  })() : null;

  for (const v of Y.marks) {
    const p = Y.at(v);
    if (flat) {
      if (Y.grid) line(left + p * pw, top, left + p * pw, top + ph, RULE);
      if (Y.shown) label(Y.text(v), left + p * pw - 40, top + ph + size, 80, "center");
    } else {
      const y = top + ph * (1 - p);
      if (Y.grid) line(left, y, left + pw, y, RULE);
      if (Y.shown) label(Y.text(v), left - yText - 40, y, yText + 40 - size * 0.5, "right");
    }
  }
  if (Y2?.shown) for (const v of Y2.marks) label(Y2.text(v), left + pw + size * 0.5, top + ph * (1 - Y2.at(v)), 80, "left");
  const zero = Y.at(Math.max(Y.from, 0));
  if (flat) line(left + zero * pw, top, left + zero * pw, top + ph, "BFBFBF");
  else line(left, top + ph * (1 - zero), left + pw, top + ph * (1 - zero), "BFBFBF");

  const slot = (flat ? ph : pw) / n;
  if (X) {
    for (let v = X.lo; v <= X.hi + X.step * 1e-6; v += X.step) label(formatNumber(Number(v.toPrecision(12)), "General").text, left + X.at(v) * pw - 40, top + ph + size, 80, "center");
  } else if (catShown) {
    const every = tilt ? 1 : flat ? Math.ceil((size * 1.3) / slot) : Math.max(1, Math.ceil(Math.min(size * 4, Math.max(...names.map((s) => wide(s.split(" ")[0])))) / slot));
    names.forEach((t, i) => {
      if (!t || i % every) return;
      const m = (i + 0.5) * slot;
      if (flat) label(t, 0, top + ph - m, left - size * 0.5, "right");
      else if (tilt) {
        const lw = wide(t) + size;
        label(t, left + m - lw / 2 - lw * 0.354, top + ph + size * 0.7 + lw * 0.354, lw, "right", size, {}, 315);
      } else label(t, left + m - (slot * every) / 2, top + ph + size, slot * every, "center");
    });
  }

  for (const p of [...plots].sort((a, b) => Number(b.kind === "area") - Number(a.kind === "area") || Number(a.kind === "line") - Number(b.kind === "line"))) {
    const V = p.second && Y2 ? Y2 : Y;
    const base = V.at(Math.max(V.from, Math.min(V.to, 0)));
    const total = (i: number) => p.series.reduce((a, s) => a + Math.abs(s.vals[i] ?? 0), 0) || 1;
    const share = (v: number, i: number) => (p.stack === "percent" ? v / total(i) : v);
    const tops = new Array<number>(n).fill(0);
    const lows = new Array<number>(n).fill(0);
    const note = (s: Series, v: number, x: number, y: number, light: boolean) => { if (s.labels?.value) label(formatNumber(v, s.format).text, x - 40, y, 80, "center", size, light ? { color: "FFFFFF" } : { color: "404040" }); };
    if (p.kind === "bar" || p.kind === "col") {
      const k = p.stack ? 1 : p.series.length;
      const over = p.stack ? 0 : p.overlap;
      const bw = slot / (k - (k - 1) * over + p.gap);
      p.series.forEach((s, si) => {
        for (let i = 0; i < n; i++) {
          const v = s.vals[i];
          if (!v) continue;
          const sv = share(v, i);
          const from = p.stack ? (sv > 0 ? tops[i] : lows[i]) : 0;
          if (p.stack) { if (sv > 0) tops[i] += sv; else lows[i] += sv; }
          const [a, b] = [p.stack ? V.at(from) : base, V.at(from + sv)];
          const off = i * slot + (slot - bw * (k - (k - 1) * over)) / 2 + (p.stack ? 0 : si * bw * (1 - over));
          const fill = s.points.get(i) ?? s.color;
          if (p.kind === "bar") {
            box(left + Math.min(a, b) * pw, top + ph - off - bw, Math.abs(b - a) * pw, bw, fill);
            note(s, v, left + (p.stack ? (a + b) / 2 : b) * pw + (p.stack ? 0 : size * 1.4), top + ph - off - bw / 2, !!p.stack);
          } else {
            box(left + off, top + ph * (1 - Math.max(a, b)), bw, Math.abs(b - a) * ph, fill);
            note(s, v, left + off + bw / 2, top + ph * (1 - (p.stack ? (a + b) / 2 : b)) - (p.stack ? 0 : size * 0.8), !!p.stack);
          }
        }
      });
      continue;
    }
    for (const s of p.series) {
      const pts: [number, number][] = [];
      const under: [number, number][] = [];
      const runs: [number, number][][] = [[]];
      for (let i = 0; i < Math.max(n, s.vals.length); i++) {
        const v = s.vals[i];
        if (v === undefined) {
          if (p.kind !== "area" && runs.at(-1)!.length) runs.push([]);
          if (p.kind !== "area") continue;
        }
        const sv = share(v ?? 0, i);
        const from = p.stack ? tops[i] : 0;
        if (p.stack) tops[i] += sv;
        const x = left + (X ? X.at(s.xs[i]) * pw : p.kind === "area" && n > 1 ? (i / (n - 1)) * pw : (i + 0.5) * slot);
        const y = top + ph * (1 - V.at(from + sv));
        pts.push([x, y]);
        under.push([x, top + ph * (1 - (p.stack ? V.at(from) : base))]);
        runs.at(-1)!.push([x, y]);
        note(s, v ?? 0, x, y - size * 0.9, false);
      }
      if (p.kind === "area") {
        if (pts.length > 1) poly([...pts, ...under.reverse()], { fill: s.color, close: true });
        continue;
      }
      if (s.line) for (const r of runs) if (r.length > 1) poly(r, { stroke: s.color, w: s.width });
      if (s.marker) for (const [x, y] of pts) out.push({ x: x - 2.5, y: y - 2.5, w: 5, h: 5, shape: { kind: "ellipse", fill: s.color } });
    }
  }
  return out;
}
