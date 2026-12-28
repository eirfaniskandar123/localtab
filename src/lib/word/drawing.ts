/** Pictures, shapes and text boxes of a Word file, in today's format (DrawingML) and the old one (VML). */
import { type El, findAll, kid, kids, path } from "@/lib/sheet/xml";
import { chartParts } from "./chart";
import type { Block, Drawing, Part, Place, Shape } from "./model";
import type { Theme } from "./styles";

const EMU = 12700;
const emu = (v: string | undefined, or = 0) => (v === undefined || !Number.isFinite(Number(v)) ? or : Number(v) / EMU);
const yes = (v: string | undefined) => v === "1" || v === "true";

export interface DrawContext {
  theme: Theme;
  /** Path in the file for a relation of this part. */
  target: (id: string | undefined) => string | undefined;
  /** The parts of a drawing kept in another file, like SmartArt. */
  xml: (path: string) => El | undefined;
  diagram: (dataId: string | undefined) => El | undefined;
  blocks: (el: El) => Block[];
  leave: (what: string) => void;
}

/** Lighter, darker and other changes a theme colour can carry. */
export function drawColor(el: El | undefined, theme: Theme, self?: string): string | undefined {
  const c = el && (/Clr$/.test(el.n) ? el : kids(el).find((k) => /Clr$/.test(k.n)));
  if (!c) return undefined;
  let v = c.n === "srgbClr" ? c.a.val : c.n === "sysClr" ? (c.a.lastClr ?? "000000") : c.n === "schemeClr" ? (c.a.val === "phClr" ? self : theme.colors[c.a.val]) : c.n === "prstClr" ? ({ black: "000000", white: "FFFFFF", red: "FF0000", green: "008000", blue: "0000FF", yellow: "FFFF00", gray: "808080", grey: "808080" }[c.a.val] ?? "000000") : undefined;
  if (!v) return undefined;
  for (const m of kids(c)) {
    const p = Number(m.a.val) / 100000;
    const rgb = [0, 2, 4].map((i) => parseInt(v!.slice(i, i + 2), 16) / 255);
    const max = Math.max(...rgb);
    const min = Math.min(...rgb);
    const l = (max + min) / 2;
    const setL = (n: number) => {
      const t = Math.max(0, Math.min(1, n));
      // Keeps the hue: the colour is moved toward white or black.
      return rgb.map((x) => (t >= l ? (l === 1 ? 1 : x + ((1 - x) * (t - l)) / (1 - l)) : l === 0 ? 0 : (x * t) / l));
    };
    let out = rgb;
    if (m.n === "lumMod") out = setL(l * p);
    else if (m.n === "lumOff") out = setL(l + p);
    else if (m.n === "shade") out = rgb.map((x) => x * Math.sqrt(p));
    else if (m.n === "tint") out = rgb.map((x) => 1 - (1 - x) * p);
    else continue;
    v = out.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  return v.toUpperCase();
}

function fillOf(sp: El | undefined, theme: Theme, self?: string): string | undefined | null {
  for (const k of kids(sp)) {
    if (k.n === "noFill") return null;
    if (k.n === "solidFill") return drawColor(k, theme, self);
    if (k.n === "gradFill") return drawColor(kids(kid(k, "gsLst"), "gs")[0], theme, self);
    if (k.n === "pattFill") return drawColor(kid(k, "bgClr"), theme, self);
  }
  return undefined;
}

/** Simple outlines, in a box of 1 by 1. Everything else is drawn as its box. */
const PATHS: Record<string, (string | number)[][]> = {
  triangle: [["M", 0.5, 0], ["L", 1, 1], ["L", 0, 1], ["Z"]],
  flowChartDecision: [["M", 0.5, 0], ["L", 1, 0.5], ["L", 0.5, 1], ["L", 0, 0.5], ["Z"]],
  rtTriangle: [["M", 0, 0], ["L", 1, 1], ["L", 0, 1], ["Z"]],
  diamond: [["M", 0.5, 0], ["L", 1, 0.5], ["L", 0.5, 1], ["L", 0, 0.5], ["Z"]],
  parallelogram: [["M", 0.25, 0], ["L", 1, 0], ["L", 0.75, 1], ["L", 0, 1], ["Z"]],
  trapezoid: [["M", 0.25, 0], ["L", 0.75, 0], ["L", 1, 1], ["L", 0, 1], ["Z"]],
  hexagon: [["M", 0.25, 0], ["L", 0.75, 0], ["L", 1, 0.5], ["L", 0.75, 1], ["L", 0.25, 1], ["L", 0, 0.5], ["Z"]],
  rightArrow: [["M", 0, 0.25], ["L", 0.65, 0.25], ["L", 0.65, 0], ["L", 1, 0.5], ["L", 0.65, 1], ["L", 0.65, 0.75], ["L", 0, 0.75], ["Z"]],
  leftArrow: [["M", 1, 0.25], ["L", 0.35, 0.25], ["L", 0.35, 0], ["L", 0, 0.5], ["L", 0.35, 1], ["L", 0.35, 0.75], ["L", 1, 0.75], ["Z"]],
  downArrow: [["M", 0.25, 0], ["L", 0.25, 0.65], ["L", 0, 0.65], ["L", 0.5, 1], ["L", 1, 0.65], ["L", 0.75, 0.65], ["L", 0.75, 0], ["Z"]],
  upArrow: [["M", 0.25, 1], ["L", 0.25, 0.35], ["L", 0, 0.35], ["L", 0.5, 0], ["L", 1, 0.35], ["L", 0.75, 0.35], ["L", 0.75, 1], ["Z"]],
  chevron: [["M", 0, 0], ["L", 0.7, 0], ["L", 1, 0.5], ["L", 0.7, 1], ["L", 0, 1], ["L", 0.3, 0.5], ["Z"]],
  homePlate: [["M", 0, 0], ["L", 0.7, 0], ["L", 1, 0.5], ["L", 0.7, 1], ["L", 0, 1], ["Z"]],
  bentConnector3: [["M", 0, 0], ["L", 0.5, 0], ["L", 0.5, 1], ["L", 1, 1]],
  leftBracket: [["M", 1, 0], ["L", 0, 0], ["L", 0, 1], ["L", 1, 1]],
  rightBracket: [["M", 0, 0], ["L", 1, 0], ["L", 1, 1], ["L", 0, 1]],
  star5: Array.from({ length: 10 }, (_, i) => [i ? "L" : "M", 0.5 + (i % 2 ? 0.2 : 0.5) * Math.sin((i * Math.PI) / 5), 0.52 - (i % 2 ? 0.2 : 0.52) * Math.cos((i * Math.PI) / 5)]).concat([["Z"]]) as (string | number)[][],
};
/** Where text goes in an outline that isn't a box: top, right, bottom and left. */
const INSIDE: Record<string, [number, number, number, number]> = {
  ellipse: [0.146, 0.146, 0.146, 0.146], flowChartConnector: [0.146, 0.146, 0.146, 0.146], triangle: [0.5, 0.25, 0, 0.25], diamond: [0.25, 0.25, 0.25, 0.25], flowChartDecision: [0.25, 0.25, 0.25, 0.25],
  rightArrow: [0.25, 0.17, 0.25, 0], leftArrow: [0.25, 0, 0.25, 0.17], parallelogram: [0.1, 0.12, 0.1, 0.12], hexagon: [0.12, 0.12, 0.12, 0.12], chevron: [0, 0.3, 0, 0.3], homePlate: [0, 0.15, 0, 0],
};
const ROUND = /^(roundRect|round2SameRect|round1Rect|snip|flowChartAlternateProcess|wedgeRoundRectCallout|flowChartTerminator)/;

function customPath(g: El): (string | number)[][] | undefined {
  const out: (string | number)[][] = [];
  for (const p of kids(kid(g, "pathLst"), "path")) {
    const w = Number(p.a.w) || 1;
    const h = Number(p.a.h) || 1;
    for (const c of kids(p)) {
      const pts = kids(c, "pt").flatMap((t) => [Number(t.a.x) / w, Number(t.a.y) / h]);
      if (pts.some((n) => !Number.isFinite(n))) return undefined;
      if (c.n === "moveTo") out.push(["M", ...pts]);
      else if (c.n === "lnTo") out.push(["L", ...pts]);
      else if (c.n === "cubicBezTo") out.push(["C", ...pts]);
      else if (c.n === "quadBezTo") out.push(["C", pts[0], pts[1], pts[0], pts[1], pts[2], pts[3]]);
      else if (c.n === "close") out.push(["Z"]);
      else return undefined;
    }
  }
  return out.length ? out : undefined;
}

function shapeOf(sp: El, cx: DrawContext): Shape | null {
  const pr = kid(sp, "spPr");
  const st = kid(sp, "style");
  const geo = kid(pr, "prstGeom")?.a.prst ?? "";
  const cust = kid(pr, "custGeom");
  const xf = kid(pr, "xfrm");
  const isLine = /^(line|straightConnector1)$/.test(geo);
  const s: Shape = { kind: isLine ? "line" : geo === "ellipse" || geo === "flowChartConnector" ? "ellipse" : ROUND.test(geo) ? "round" : "rect" };
  const p = cust ? customPath(cust) : PATHS[geo];
  if (p) Object.assign(s, { kind: "path", path: p });
  if (yes(xf?.a.flipH) || yes(xf?.a.flipV)) s.flip = { h: yes(xf?.a.flipH), v: yes(xf?.a.flipV) };
  const own = fillOf(pr, cx.theme);
  const ref = kid(st, "fillRef");
  if (own) s.fill = own;
  else if (own === undefined && ref && ref.a.idx !== "0" && !isLine) s.fill = drawColor(ref, cx.theme);
  const ln = kid(pr, "ln");
  const lref = kid(st, "lnRef");
  const lf = fillOf(ln, cx.theme);
  if (lf !== null && (lf || ln || (lref && lref.a.idx !== "0"))) {
    const color = lf ?? drawColor(lref, cx.theme) ?? (ln && kids(ln).length ? "000000" : undefined);
    const dash = kid(ln, "prstDash")?.a.val;
    if (color) s.stroke = { color, w: emu(ln?.a.w, 0.75) || 0.75, ...(dash && dash !== "solid" && { dash: true }) };
  }
  const end = (n: string) => { const t = kid(ln, n)?.a.type; return !!t && t !== "none"; };
  if (end("headEnd") || end("tailEnd")) s.arrow = { start: end("headEnd"), end: end("tailEnd") };
  const tx = path(sp, "txbx", "txbxContent");
  if (tx) {
    const b = kid(sp, "bodyPr");
    s.text = { blocks: cx.blocks(tx), inset: [emu(b?.a.tIns, 3.6), emu(b?.a.rIns, 7.2), emu(b?.a.bIns, 3.6), emu(b?.a.lIns, 7.2)], anchor: b?.a.anchor === "ctr" ? "center" : b?.a.anchor === "b" ? "bottom" : "top", ...(kid(b, "spAutoFit") && { grow: true }), ...(INSIDE[geo] && { box: INSIDE[geo] }) };
  }
  return s;
}

interface Box { x: number; y: number; sx: number; sy: number }

/** Every picture and shape inside a drawing, with groups worked out. */
function partsOf(el: El, w: number, h: number, cx: DrawContext, box: Box | null, out: Part[]) {
  const at = (xf: El | undefined) => {
    const o = kid(xf, "off");
    const e = kid(xf, "ext");
    if (!box) return { x: 0, y: 0, w, h };
    return { x: box.x + emu(o?.a.x) * box.sx, y: box.y + emu(o?.a.y) * box.sy, w: emu(e?.a.cx) * box.sx, h: emu(e?.a.cy) * box.sy };
  };
  const turnOf = (xf: El | undefined) => { const r = Number(xf?.a.rot ?? 0) / 60000; return r ? { turn: r } : {}; };
  if (el.n === "pic") {
    const xf = path(el, "spPr", "xfrm");
    const blip = path(el, "blipFill", "blip");
    // A sharp drawing may come with a plain picture of it. The plain one always opens.
    const ref = cx.target(blip?.a.embed);
    const c = path(el, "blipFill", "srcRect");
    const crop = c && ["l", "t", "r", "b"].map((k) => (Number(c.a[k]) || 0) / 100000);
    const line = kid(kid(el, "spPr"), "ln");
    const color = line && fillOf(line, cx.theme);
    if (ref) out.push({ ...at(xf), ...turnOf(xf), picture: { ref, ...(crop?.some(Boolean) && { crop: crop as [number, number, number, number] }) }, ...(color && { shape: { kind: "rect", stroke: { color, w: emu(line.a.w, 0.75) } } }) });
    return;
  }
  if (el.n === "wsp" || el.n === "sp" || el.n === "cxnSp") {
    const xf = path(el, "spPr", "xfrm");
    const s = shapeOf(el, cx);
    if (s) out.push({ ...at(xf), ...turnOf(xf), shape: s });
    return;
  }
  if (el.n === "wgp" || el.n === "grpSp" || el.n === "wpc" || el.n === "spTree") {
    const xf = path(el, "grpSpPr", "xfrm");
    const o = at(xf);
    const cho = kid(xf, "chOff");
    const che = kid(xf, "chExt");
    const cw = emu(che?.a.cx) || o.w || w;
    const ch = emu(che?.a.cy) || o.h || h;
    const sx = (o.w || w) / cw;
    const sy = (o.h || h) / ch;
    const inner: Box = xf || el.n === "wgp" || el.n === "grpSp" ? { x: o.x - emu(cho?.a.x) * sx, y: o.y - emu(cho?.a.y) * sy, sx, sy } : { x: 0, y: 0, sx: 1, sy: 1 };
    for (const k of kids(el)) partsOf(k, w, h, cx, inner, out);
    return;
  }
  if (el.n === "AlternateContent") partsOf(pickAlternate(el) ?? el, w, h, cx, box, out);
  else if (el.n === "Choice" || el.n === "Fallback") for (const k of kids(el)) partsOf(k, w, h, cx, box, out);
}

/** The version of a drawing that can be read here. */
export function pickAlternate(el: El): El | undefined {
  const c = kids(el, "Choice").find((k) => /^(wps|wpg|wpc|w14|w15|a14|c14|cx14?|am3d|aink)?$/.test(k.a.Requires ?? "") && !/^(cx|am3d|aink)/.test(k.a.Requires ?? "") && kids(k).length);
  return c ?? kid(el, "Fallback") ?? kid(el, "Choice");
}

export function readDrawing(el: El, cx: DrawContext): Drawing | null {
  const box = kid(el, "inline") ?? kid(el, "anchor");
  if (!box) return null;
  const e = kid(box, "extent");
  const w = emu(e?.a.cx);
  const h = emu(e?.a.cy);
  const pr = kid(box, "docPr");
  if (yes(pr?.a.hidden)) return null;
  const out: Drawing = { t: "drawing", w, h, parts: [], alt: pr?.a.descr || pr?.a.title };
  for (const k of kids(path(box, "graphic", "graphicData"))) {
    if (k.n === "chart") {
      const file = cx.target(k.a.id);
      const parts = file ? chartParts(cx.xml(file), w, h, cx.theme) : null;
      if (parts) out.parts.push(...parts);
      else cx.leave("chart");
    }
    else if (k.n === "relIds") {
      const d = cx.diagram(k.a.dm);
      const tree = kid(d, "spTree");
      if (tree) partsOf(tree, w, h, cx, { x: 0, y: 0, sx: 1, sy: 1 }, out.parts);
      else cx.leave("SmartArt drawing");
    } else partsOf(k, w, h, cx, null, out.parts);
  }
  if (box.n === "anchor") {
    const ph = kid(box, "positionH");
    const pv = kid(box, "positionV");
    const wrap = kids(box).find((k) => /^wrap/.test(k.n))?.n ?? "wrapNone";
    const txt = (p: El | undefined, n: string) => { const c = kid(p, n)?.c[0]; return typeof c === "string" ? c.trim() : undefined; };
    const hf = ph?.a.relativeFrom ?? "column";
    const vf = pv?.a.relativeFrom ?? "paragraph";
    const ha = txt(ph, "align");
    const va = txt(pv, "align");
    const place: Place = {
      behind: yes(box.a.behindDoc),
      z: Number(box.a.relativeHeight) || 0,
      h: { from: hf === "leftMargin" || hf === "rightMargin" ? hf : hf === "page" || /Margin$/.test(hf) ? "page" : hf === "margin" ? "margin" : hf === "character" ? "character" : "column", ...(ha ? { align: ha === "center" ? "center" : ha === "right" || ha === "outside" ? "right" : "left" } : { at: emu(txt(ph, "posOffset")) }) },
      v: { from: vf === "topMargin" || vf === "bottomMargin" ? vf : vf === "page" || /Margin$/.test(vf) ? "page" : vf === "margin" ? "margin" : vf === "line" ? "line" : "paragraph", ...(va ? { align: va === "center" ? "center" : va === "bottom" || va === "outside" ? "bottom" : "top" } : { at: emu(txt(pv, "posOffset")) }) },
      wrap: wrap === "wrapNone" ? "none" : wrap === "wrapTopAndBottom" ? "topBottom" : "square",
      dist: [emu(box.a.distT), emu(box.a.distR), emu(box.a.distB), emu(box.a.distL)],
    };
    if (yes(box.a.simplePos)) {
      const s = kid(box, "simplePos");
      place.h = { from: "page", at: emu(s?.a.x) };
      place.v = { from: "page", at: emu(s?.a.y) };
    }
    out.place = place;
  }
  return out;
}

const css = (s: string | undefined) => Object.fromEntries((s ?? "").split(";").map((x) => x.split(":").map((y) => y.trim())).filter((x) => x.length === 2)) as Record<string, string>;
function len(v: string | undefined): number | undefined {
  const m = /^(-?[\d.]+)\s*(pt|in|cm|mm|px|pc)?$/.exec(v ?? "");
  if (!m) return undefined;
  return Number(m[1]) * ({ pt: 1, in: 72, cm: 72 / 2.54, mm: 72 / 25.4, px: 0.75, pc: 12 }[m[2] ?? "px"] ?? 1);
}
const vmlColor = (v: string | undefined, or?: string) => {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})\b/i.exec(v ?? "");
  if (m) return (m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1]).toUpperCase();
  return ({ white: "FFFFFF", black: "000000", red: "FF0000", blue: "0000FF", green: "008000", yellow: "FFFF00", silver: "C0C0C0", gray: "808080", window: "FFFFFF", windowtext: "000000" } as Record<string, string>)[(v ?? "").split(" ")[0].toLowerCase()] ?? or;
};

/** The old drawing format. */
export function readVml(el: El, cx: DrawContext): Drawing | null {
  const top = kids(el).find((k) => /^(shape|rect|roundrect|oval|line|group)$/.test(k.n));
  if (!top) return null;
  const s = css(top.a.style);
  if (s.visibility === "hidden") return null;
  let w = len(s.width) ?? 0;
  let h = len(s.height) ?? 0;
  const out: Drawing = { t: "drawing", w, h, parts: [], alt: top.a.alt };
  const one = (e: El, x: number, y: number, pw: number, ph: number) => {
    const img = kid(e, "imagedata");
    const ref = cx.target(img?.a.id ?? img?.a.relid);
    if (ref) {
      const f = (v: string | undefined) => (v === undefined ? 0 : /f$/.test(v) ? Number.parseFloat(v) / 65536 : Number(v) || 0);
      const crop = [f(img!.a.cropleft), f(img!.a.croptop), f(img!.a.cropright), f(img!.a.cropbottom)] as [number, number, number, number];
      out.parts.push({ x, y, w: pw, h: ph, picture: { ref, ...(crop.some(Boolean) && { crop }) } });
      return;
    }
    if (findAll(e, "textpath").length) return cx.leave("WordArt text");
    const no = (v: string | undefined) => v === "f" || v === "false";
    const tb = kid(e, "textbox");
    const tx = kid(tb, "txbxContent");
    const shape: Shape = { kind: e.n === "oval" ? "ellipse" : e.n === "roundrect" ? "round" : e.n === "line" ? "line" : "rect" };
    if (!no(e.a.filled) && (e.n !== "shape" || e.a.fillcolor || tx)) shape.fill = vmlColor(e.a.fillcolor, "FFFFFF");
    if (!no(e.a.stroked)) shape.stroke = { color: vmlColor(e.a.strokecolor, "000000")!, w: len(e.a.strokeweight) ?? 0.75 };
    if (tx) {
      const i = (tb!.a.inset ?? "").split(",").map((v) => len(v.trim()));
      shape.text = { blocks: cx.blocks(tx), inset: [i[1] ?? 3.6, i[2] ?? 7.2, i[3] ?? 3.6, i[0] ?? 7.2], anchor: css(e.a.style)["v-text-anchor"] === "middle" ? "center" : "top" };
    } else if (e.n === "shape" && !e.a.fillcolor && !e.a.path && e.a.type) return;
    out.parts.push({ x, y, w: pw, h: ph, shape });
  };
  if (top.n === "group") {
    const [ox, oy] = (top.a.coordorigin ?? "0,0").split(",").map(Number);
    const [cw, ch] = (top.a.coordsize ?? "1000,1000").split(",").map(Number);
    for (const k of kids(top)) {
      if (!/^(shape|rect|roundrect|oval)$/.test(k.n)) continue;
      const c = css(k.a.style);
      const n = (v: string | undefined) => Number.parseFloat(v ?? "0") || 0;
      one(k, ((n(c.left) - (ox || 0)) * w) / (cw || 1), ((n(c.top) - (oy || 0)) * h) / (ch || 1), (n(c.width) * w) / (cw || 1), (n(c.height) * h) / (ch || 1));
    }
  } else if (top.n === "line") {
    const p = (v: string | undefined) => (v ?? "0,0").split(",").map((x) => len(x.trim()) ?? 0);
    const [x1, y1] = p(top.a.from);
    const [x2, y2] = p(top.a.to);
    w = Math.abs(x2 - x1);
    h = Math.abs(y2 - y1);
    Object.assign(out, { w, h });
    one(top, 0, 0, w, h);
    s["margin-left"] ??= `${Math.min(x1, x2)}pt`;
    s["margin-top"] ??= `${Math.min(y1, y2)}pt`;
  } else one(top, 0, 0, w, h);
  if (s.position === "absolute") {
    const hr = s["mso-position-horizontal-relative"];
    const vr = s["mso-position-vertical-relative"];
    const ha = s["mso-position-horizontal"];
    const va = s["mso-position-vertical"];
    const wr = kid(top, "wrap")?.a.type;
    out.place = {
      behind: Number(s["z-index"] ?? 0) < 0,
      h: { from: hr === "page" ? "page" : hr === "margin" ? "margin" : "column", ...(ha && ha !== "absolute" ? { align: ha === "center" ? "center" : ha === "right" ? "right" : "left" } : { at: len(s["margin-left"]) ?? len(s.left) ?? 0 }) },
      v: { from: vr === "page" ? "page" : vr === "margin" ? "margin" : "paragraph", ...(va && va !== "absolute" ? { align: va === "center" ? "center" : va === "bottom" ? "bottom" : "top" } : { at: len(s["margin-top"]) ?? len(s.top) ?? 0 }) },
      wrap: wr === "square" || wr === "tight" || wr === "through" ? "square" : wr === "topAndBottom" ? "topBottom" : "none",
      dist: [0, 9, 0, 9],
    };
  }
  return out.parts.length ? out : null;
}
