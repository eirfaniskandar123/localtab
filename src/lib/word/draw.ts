/**
 * Draws laid out pages into a PDF. Text stays text: every word starts where the layout put it, in a free font
 * that's cut down to the letters used and stretched to the width of the font the file asks for.
 */
import type { PDFDocument, PDFFont, PDFImage, PDFOperator, PDFPage, PDFRef } from "pdf-lib";
import type { Fonts, Look } from "./fonts";
import type { Op, Page } from "./layout";
import type { Doc, Shape } from "./model";

type Lib = typeof import("pdf-lib");

export interface WordPdfOptions {
  /** Draw only this many pages, for the preview. */
  limit?: number;
  /** Text that the fonts can't shape, drawn by the browser: a PNG and its size in points. */
  pictureText?: (text: string, look: Look, size: number, color: string) => Promise<{ png: Uint8Array; w: number; h: number } | null>;
  toPng?: (bytes: Uint8Array, mime: string) => Promise<Uint8Array | null>;
  /** Whether a picture decodes. A broken PNG can stall pdf-lib, so the browser checks each one first. */
  canDecode?: (bytes: Uint8Array, mime: string) => Promise<boolean>;
  onPage?: (done: number, total: number) => void;
}

const rgb = (hex: string): [number, number, number] => [0, 2, 4].map((i) => (parseInt(hex.slice(i, i + 2), 16) || 0) / 255) as [number, number, number];
const r3 = (n: number) => Math.round(n * 1000) / 1000;
/** Every op of a page, with the ones inside turned boxes. */
function* every(ops: Op[]): Generator<Op> {
  for (const o of ops) {
    yield o;
    if (o.k === "group") yield* every(o.ops);
  }
}

export async function drawWord(doc: Doc, pages: Page[], fonts: Fonts, o: WordPdfOptions = {}): Promise<Uint8Array> {
  const lib = await import("pdf-lib");
  const fontkit = (await import("@pdf-lib/fontkit")) as unknown as { default: Parameters<PDFDocument["registerFontkit"]>[0] };
  const pdf = await lib.PDFDocument.create();
  pdf.registerFontkit(fontkit.default);
  if (doc.title) pdf.setTitle(doc.title, { showInWindowTitleBar: true });
  pdf.setProducer("LocalTab");
  pdf.setCreator("LocalTab Word to PDF");
  const todo = pages.slice(0, o.limit ?? pages.length);

  // The letters each font has to draw.
  const letters = new Map<string, Set<number>>();
  const refs = new Set<string>();
  for (const p of todo)
    for (const op of every(p.ops)) {
      if (op.k === "picture") refs.add(op.ref);
      if (op.k !== "text") continue;
      for (const s of fonts.pieces(op.text, op.look, op.size)) {
        if (!s.face) continue;
        let set = letters.get(s.face);
        if (!set) letters.set(s.face, (set = new Set()));
        for (const ch of s.text) set.add(cpIn(fonts, s.face, ch));
      }
    }
  const faces = new Map<string, PDFFont>();
  for (const [f, cps] of letters) faces.set(f, await pdf.embedFont(fonts.cut(f, cps)));

  const images = new Map<string, PDFImage | null>();
  for (const ref of refs) images.set(ref, await embed(pdf, doc.media.get(ref), o));

  const marks = new Map<string, [PDFPage, number, number]>();
  const heads: { level: number; text: string; page: PDFPage; y: number }[] = [];
  const links: { page: PDFPage; x: number; y: number; w: number; h: number; to: string }[] = [];
  for (const [i, p] of todo.entries()) {
    const page = pdf.addPage([p.w, p.h]);
    const pen = new Pen(lib, pdf, page, fonts, faces, images, o);
    if (p.back && !/^f{6}$/i.test(p.back)) pen.rect(0, 0, p.w, p.h, p.back);
    await pen.ops(p.ops, p.h);
    pen.end();
    for (const op of p.ops) {
      if (op.k === "mark") marks.set(op.name, [page, op.x, p.h - op.y]);
      else if (op.k === "heading") heads.push({ level: op.level, text: op.text, page, y: p.h - op.y });
      else if (op.k === "link") links.push({ page, x: op.x, y: p.h - op.y - op.h, w: op.w, h: op.h, to: op.to });
    }
    o.onPage?.(i + 1, todo.length);
    if (i % 8 === 7) await new Promise((r) => setTimeout(r));
  }

  const { context: cx } = pdf;
  for (const l of links) {
    const at = l.to[0] === "#" ? marks.get(l.to.slice(1)) : undefined;
    if (l.to[0] === "#" && !at) continue;
    if (!at && !/^(https?|mailto|tel|ftp):/i.test(l.to)) continue;
    const a = cx.obj({
      Type: "Annot", Subtype: "Link", Rect: [r3(l.x), r3(l.y), r3(l.x + l.w), r3(l.y + l.h)], Border: [0, 0, 0],
      ...(at ? { Dest: [at[0].ref, "XYZ", null, r3(at[2] + 2), null] } : { A: { Type: "Action", S: "URI", URI: lib.PDFString.of(encodeURI(decode(l.to)).replace(/[()\\]/g, "\\$&")) } }),
    });
    l.page.node.addAnnot(cx.register(a));
  }
  if (heads.length > 1) outline(lib, pdf, heads);
  return pdf.save();
}

const decode = (s: string) => {
  try {
    return decodeURI(s);
  } catch {
    return s;
  }
};

/** Bookmarks at the side of the PDF, from the headings. */
function outline(lib: Lib, pdf: PDFDocument, heads: { level: number; text: string; page: PDFPage; y: number }[]) {
  const { context: cx } = pdf;
  interface Node { ref: PDFRef; parent: Node | null; kids: Node[]; h?: (typeof heads)[number]; level: number }
  const root: Node = { ref: cx.nextRef(), parent: null, kids: [], level: 0 };
  let cur = root;
  for (const h of heads) {
    while (cur.level >= h.level && cur.parent) cur = cur.parent;
    const n: Node = { ref: cx.nextRef(), parent: cur, kids: [], h, level: h.level };
    cur.kids.push(n);
    cur = n;
  }
  const count = (n: Node): number => n.kids.reduce((a, k) => a + 1 + count(k), 0);
  const write = (n: Node) => {
    const d = cx.obj({}) as import("pdf-lib").PDFDict;
    const set = (k: string, v: Parameters<typeof d.set>[1]) => d.set(lib.PDFName.of(k), v);
    if (!n.h) set("Type", lib.PDFName.of("Outlines"));
    else {
      set("Title", lib.PDFHexString.fromText(n.h.text.slice(0, 300)));
      set("Parent", n.parent!.ref);
      set("Dest", cx.obj([n.h.page.ref, "XYZ", null, r3(n.h.y + 4), null]));
      const i = n.parent!.kids.indexOf(n);
      if (i) set("Prev", n.parent!.kids[i - 1].ref);
      if (i < n.parent!.kids.length - 1) set("Next", n.parent!.kids[i + 1].ref);
    }
    if (n.kids.length) {
      set("First", n.kids[0].ref);
      set("Last", n.kids.at(-1)!.ref);
      // The chapters show, and what's in them is folded.
      set("Count", lib.PDFNumber.of(n.h ? -count(n) : n.kids.length));
    }
    cx.assign(n.ref, d);
    n.kids.forEach(write);
  };
  write(root);
  pdf.catalog.set(lib.PDFName.of("Outlines"), root.ref);
}

async function embed(pdf: PDFDocument, m: { bytes: Uint8Array; mime: string } | undefined, o: WordPdfOptions): Promise<PDFImage | null> {
  if (!m) return null;
  const b = m.bytes;
  const jpg = b[0] === 0xff && b[1] === 0xd8;
  const png = b[0] === 0x89 && b[1] === 0x50;
  const mime = jpg ? "image/jpeg" : png ? "image/png" : m.mime;
  try {
    if ((jpg || png) && (!o.canDecode || (await o.canDecode(b, mime)))) return await (jpg ? pdf.embedJpg(b) : pdf.embedPng(b));
  } catch {
    // The browser may still read it.
  }
  try {
    const p = await o.toPng?.(b, mime);
    return p ? await pdf.embedPng(p) : null;
  } catch {
    return null;
  }
}

/** The letter a font draws for another one: a hyphen that doesn't break is a hyphen. */
function cpIn(fonts: Fonts, face: string, ch: string): number {
  const cp = ch.codePointAt(0)!;
  if (fonts.face(face)?.glyph(cp)) return cp;
  if (cp === 0x2011 || cp === 0x2010 || cp === 0x2212) return 0x2d;
  if (cp === 0xa0 || (cp >= 0x2000 && cp <= 0x200a) || cp === 0x202f || cp === 0x3000) return 0x20;
  return cp;
}

class Pen {
  private out: PDFOperator[] = [];
  private fill = "";
  private font = "";
  private H = 0;

  constructor(private lib: Lib, private pdf: PDFDocument, private page: PDFPage, private fonts: Fonts, private faces: Map<string, PDFFont>, private images: Map<string, PDFImage | null>, private o: WordPdfOptions) {
    this.H = page.getHeight();
  }

  end() {
    this.page.pushOperators(...this.out);
  }

  private color(hex = "000000") {
    if (hex === this.fill) return;
    this.fill = hex;
    this.out.push(this.lib.setFillingRgbColor(...rgb(hex)));
  }

  private save() {
    this.out.push(this.lib.pushGraphicsState());
  }

  private restore() {
    this.out.push(this.lib.popGraphicsState());
    this.fill = "";
    this.font = "";
  }

  rect(x: number, y: number, w: number, h: number, color: string) {
    this.color(color);
    this.out.push(this.lib.rectangle(r3(x), r3(this.H - y - h), r3(w), r3(h)), this.lib.fill());
  }

  async ops(ops: Op[], H: number) {
    const L = this.lib;
    const was = this.H;
    this.H = H;
    for (const op of ops) {
      if (op.k === "text") await this.text(op);
      else if (op.k === "rect") this.rect(op.x, op.y, op.w, op.h, op.color);
      else if (op.k === "line") this.line(op);
      else if (op.k === "picture") this.picture(op);
      else if (op.k === "shape") this.shape(op);
      else if (op.k === "group") {
        const a = (-op.turn * Math.PI) / 180;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const [mx, my] = [op.x + op.w / 2, H - op.y - op.h / 2];
        this.save();
        this.out.push(L.concatTransformationMatrix(c, s, -s, c, r3(mx - (c * op.w) / 2 + (s * op.h) / 2), r3(my - (s * op.w) / 2 - (c * op.h) / 2)));
        await this.ops(op.ops, op.h);
        this.restore();
      }
    }
    this.H = was;
  }

  private line(op: Op & { k: "line" }) {
    const L = this.lib;
    const y = this.H - op.y;
    const out = this.out;
    this.save();
    out.push(L.setStrokingRgbColor(...rgb(op.color)), L.setLineWidth(r3(op.w)));
    if (op.style === "dotted") out.push(L.setDashPattern([r3(op.w), r3(op.w * 1.5)], 0));
    if (op.style === "dash") out.push(L.setDashPattern([r3(op.w * 4), r3(op.w * 3)], 0));
    out.push(L.moveTo(r3(op.x), r3(y)));
    if (op.style === "wave") {
      const n = Math.max(1, Math.round(op.dx / 3));
      const d = op.dx / n;
      for (let i = 0; i < n; i++) {
        const x = op.x + i * d;
        const up = i % 2 ? -1.2 : 1.2;
        out.push(L.appendBezierCurve(r3(x + d / 3), r3(y + up), r3(x + (d * 2) / 3), r3(y + up), r3(x + d), r3(y)));
      }
    } else out.push(L.lineTo(r3(op.x + op.dx), r3(y - op.dy)));
    out.push(L.stroke());
    this.restore();
  }

  private picture(op: Op & { k: "picture" }) {
    const img = this.images.get(op.ref);
    if (!img || op.w <= 0 || op.h <= 0) return;
    const L = this.lib;
    const [l, t, r, b] = op.crop ?? [0, 0, 0, 0];
    const w = op.w / Math.max(0.01, 1 - l - r);
    const h = op.h / Math.max(0.01, 1 - t - b);
    this.save();
    if (op.crop) this.out.push(L.rectangle(r3(op.x), r3(this.H - op.y - op.h), r3(op.w), r3(op.h)), L.clip(), L.endPath());
    const name = this.page.node.newXObject("Im", img.ref);
    this.out.push(L.concatTransformationMatrix(r3(w), 0, 0, r3(h), r3(op.x - l * w), r3(this.H - op.y - op.h - b * h)), L.drawObject(name));
    this.restore();
  }

  private shape(op: Op & { k: "shape" }) {
    const L = this.lib;
    const { shape: s, w, h } = op;
    if (!s.fill && !s.stroke) return;
    const out = this.out;
    const X = (u: number) => r3(op.x + (s.flip?.h ? 1 - u : u) * w);
    const Y = (v: number) => r3(this.H - op.y - (s.flip?.v ? 1 - v : v) * h);
    this.save();
    if (s.fill) out.push(L.setFillingRgbColor(...rgb(s.fill)));
    if (s.stroke) {
      out.push(L.setStrokingRgbColor(...rgb(s.stroke.color)), L.setLineWidth(r3(s.stroke.w)));
      if (s.stroke.dash) out.push(L.setDashPattern([r3(s.stroke.w * 4), r3(s.stroke.w * 3)], 0));
    }
    let open = false;
    for (const [c, ...n] of pathOf(s, w, h) as [string, ...number[]][]) {
      if (c === "M") out.push(L.moveTo(X(n[0]), Y(n[1])));
      else if (c === "L") out.push(L.lineTo(X(n[0]), Y(n[1])));
      else if (c === "C") out.push(L.appendBezierCurve(X(n[0]), Y(n[1]), X(n[2]), Y(n[3]), X(n[4]), Y(n[5])));
      else out.push(L.closePath());
      open = c !== "Z";
    }
    out.push(s.fill && !(open && s.kind === "line") ? (s.stroke ? L.fillAndStroke() : L.fill()) : s.stroke ? L.stroke() : L.endPath());
    if (s.arrow && s.stroke) {
      const a = { x: X(0), y: Y(0) };
      const b = { x: X(1), y: Y(1) };
      out.push(L.setFillingRgbColor(...rgb(s.stroke.color)));
      const head = (p: typeof a, q: typeof a) => {
        const d = Math.hypot(p.x - q.x, p.y - q.y) || 1;
        const [ux, uy] = [(p.x - q.x) / d, (p.y - q.y) / d];
        const z = Math.max(4, s.stroke!.w * 3);
        out.push(L.moveTo(r3(p.x), r3(p.y)), L.lineTo(r3(p.x - ux * z - (uy * z) / 2), r3(p.y - uy * z + (ux * z) / 2)), L.lineTo(r3(p.x - ux * z + (uy * z) / 2), r3(p.y - uy * z - (ux * z) / 2)), L.closePath(), L.fill());
      };
      if (s.arrow.end) head(b, a);
      if (s.arrow.start) head(a, b);
    }
    this.restore();
  }

  private async text(op: Op & { k: "text" }) {
    const L = this.lib;
    const { fonts } = this;
    const { size, look } = op;
    const pieces = fonts.pieces(op.text, look, size);
    const letters = [...op.text].length;
    const own = pieces.reduce((a, p) => a + p.w, 0) + letters * (op.spacing ?? 0);
    // Letters that the file makes wider or narrower.
    const scale = own > 0 && op.w > 0 ? op.w / own : 1;
    let x = op.x;
    for (const p of pieces) {
      const chars = [...p.text];
      const wide = chars.filter((c) => c === " ").length * (op.wide ?? 0);
      const w = (p.w + chars.length * (op.spacing ?? 0)) * scale + wide;
      if (!p.face) {
        const pic = await this.o.pictureText?.(p.text, look, size, `#${op.color ?? "000000"}`);
        if (pic) {
          const img = await this.pdf.embedPng(pic.png);
          const name = this.page.node.newXObject("Tx", img.ref);
          this.save();
          this.out.push(L.concatTransformationMatrix(r3(w), 0, 0, r3(pic.h), r3(x), r3(this.H - op.y - size * 0.3)), L.drawObject(name));
          this.restore();
        }
        x += w;
        continue;
      }
      if (p.sign) {
        const { size: s, up, right, w: own } = p.sign;
        const at = { ...op, size: size * s, y: op.y - up * size, spacing: 0, wide: 0 };
        // Drawn with its own width, so it keeps its shape.
        this.piece(p.face, p.text, x + right * size, at, (fonts.face(p.face)!.width(p.text.codePointAt(0)!) * scale) / own, !!p.thick);
      } else if (p.text.trim()) this.piece(p.face, p.text, x, op, scale, !!p.thick);
      x += w;
    }
  }

  /** Text in one font. Words that would drift are put back in place, with small moves between them. */
  private piece(face: string, text: string, x: number, op: Op & { k: "text" }, scale: number, thick: boolean) {
    const L = this.lib;
    const { size, look, spacing = 0, wide = 0 } = op;
    const ttf = this.fonts.face(face)!;
    const words = text.match(/ +|[^ ]+/g) ?? [];
    const drawn = (s: string) => ([...s].reduce((a, c) => a + ttf.width(cpIn(this.fonts, face, c)), 0) * size) / 1000;
    const target = (s: string) => (this.fonts.width(s, look, size) + [...s].length * spacing) * scale + (s[0] === " " ? s.length * wide : 0);
    let sumDrawn = 0;
    let sumLetters = 0;
    for (const w of words)
      if (w[0] !== " ") {
        sumDrawn += drawn(w);
        sumLetters += this.fonts.width(w, look, size) * scale;
      }
    const th = sumDrawn ? Math.max(0.5, Math.min(2, sumLetters / sumDrawn)) : 1;
    const tc = (spacing * scale) / th;
    const arr = L.PDFArray.withContext(this.pdf.context);
    let hex = "";
    let at = 0;
    let want = 0;
    const flush = () => {
      if (hex) arr.push(L.PDFHexString.of(hex));
      hex = "";
    };
    for (const w of words) {
      if (w[0] !== " ") {
        const off = ((at - want) / (size * th)) * 1000;
        if (Math.abs(off) > 2) {
          flush();
          arr.push(L.PDFNumber.of(Math.round(off * 10) / 10));
          at = want;
        }
      }
      const cs = [...w];
      const long = (drawn(w) + cs.length * tc) * th;
      const goal = target(w);
      // What's left of the difference goes between the letters, too little to see.
      const each = w[0] !== " " && cs.length > 1 && Math.abs(long - goal) > size * 0.01 ? ((long - goal) / (cs.length - 1) / (size * th)) * 1000 : 0;
      cs.forEach((c, i) => {
        if (each && i) {
          flush();
          arr.push(L.PDFNumber.of(Math.round(each * 10) / 10));
        }
        hex += ttf.glyph(cpIn(this.fonts, face, c)).toString(16).padStart(4, "0");
      });
      at += each ? goal : long;
      want += goal;
    }
    flush();
    this.color(op.color);
    const font = this.faces.get(face)!;
    const out = this.out;
    out.push(L.beginText());
    const key = `${face} ${size}`;
    if (this.font !== key) {
      let name = this.names.get(face);
      if (!name) this.names.set(face, (name = this.page.node.newFontDictionary("F", font.ref)));
      out.push(L.setFontAndSize(name, r3(size)));
      this.font = key;
    }
    const plain = Math.abs(th - 1) < 0.002;
    if (!plain) out.push(L.PDFOperator.of("Tz" as never, [L.PDFNumber.of(r3(th * 100))]));
    if (tc) out.push(L.setCharacterSpacing(r3(tc)));
    if (thick) out.push(L.setTextRenderingMode(L.TextRenderingMode.FillAndOutline), L.setLineWidth(r3(size * 0.03)), L.setStrokingRgbColor(...rgb(op.color ?? "000000")));
    out.push(L.setTextMatrix(1, 0, 0, 1, r3(x), r3(this.H - op.y)));
    out.push(L.PDFOperator.of("TJ" as never, [arr]));
    if (!plain) out.push(L.PDFOperator.of("Tz" as never, [L.PDFNumber.of(100)]));
    if (tc) out.push(L.setCharacterSpacing(0));
    if (thick) out.push(L.setTextRenderingMode(L.TextRenderingMode.Fill));
    out.push(L.endText());
  }

  private names = new Map<string, import("pdf-lib").PDFName>();
}

/** A shape's outline in a box of 1 by 1. */
function pathOf(s: Shape, w: number, h: number): (string | number)[][] {
  if (s.kind === "path" && s.path) return s.path;
  if (s.kind === "line") return [["M", 0, 0], ["L", 1, 1]];
  if (s.kind === "ellipse") {
    const k = 0.2761;
    return [["M", 1, 0.5], ["C", 1, 0.5 + k, 0.5 + k, 1, 0.5, 1], ["C", 0.5 - k, 1, 0, 0.5 + k, 0, 0.5], ["C", 0, 0.5 - k, 0.5 - k, 0, 0.5, 0], ["C", 0.5 + k, 0, 1, 0.5 - k, 1, 0.5], ["Z"]];
  }
  if (s.kind === "round") {
    const r = Math.min(w, h) * 0.1667;
    const a = r / (w || 1);
    const b = r / (h || 1);
    const [p, q] = [a * 0.45, b * 0.45];
    return [["M", a, 0], ["L", 1 - a, 0], ["C", 1 - p, 0, 1, q, 1, b], ["L", 1, 1 - b], ["C", 1, 1 - q, 1 - p, 1, 1 - a, 1], ["L", a, 1], ["C", p, 1, 0, 1 - q, 0, 1 - b], ["L", 0, b], ["C", 0, q, p, 0, a, 0], ["Z"]];
  }
  return [["M", 0, 0], ["L", 1, 0], ["L", 1, 1], ["L", 0, 1], ["Z"]];
}
