/** Reads a .docx into paragraphs, tables and pictures, with every look and number worked out. */
import { type El, findAll, kid, kids, path, textOf } from "@/lib/sheet/xml";
import { type DrawContext, pickAlternate, readDrawing, readVml } from "./drawing";
import { mathPieces } from "./math";
import type { Block, Cell, Doc, Drawing, Edge, Edges, FieldKind, Para, Part, Row, RunProps, Section, Table } from "./model";
import { openPackage, type Package } from "./package";
import { formatNumber, mergeRun, on, type ParaSet, readEdges, readPara, readRun, readTheme, type RunSet, shade, Styles, type TableStyle, twips } from "./styles";
import { emfParts } from "./emf";
import { fromSymbolFont, isSymbolFont } from "./symbols";

interface Field {
  code: string;
  shows: "code" | "result";
  kind?: FieldKind;
  link?: string;
  /** Its result is replaced by what the tool works out. */
  mute?: boolean;
  done?: boolean;
  check?: boolean;
}

interface Where {
  part: string;
  /** The number of the note being read, for the sign at its start. */
  note?: string;
  table?: { para: ParaSet; run: RunSet };
}

export async function readWord(bytes: Uint8Array): Promise<Doc> {
  return new Reader(await openPackage(bytes)).read();
}

export class Reader {
  private styles: Styles;
  private count: ReturnType<Styles["counter"]>;
  private fields: Field[] = [];
  private left = new Map<string, number>();
  private tracked = false;
  private media: Doc["media"] = new Map();
  private notes = { foot: [] as string[], end: [] as string[] };
  private noteFormat = { foot: "decimal", end: "lowerRoman" };
  private settings: El | undefined;
  private noteParts: { foot: string; end: string };
  private deep = 0;

  constructor(private pkg: Package) {
    const rel = (t: string) => [...pkg.rels(pkg.main).values()].find((r) => r.type.endsWith(`/${t}`))?.target ?? "";
    const theme = readTheme(pkg.xml(rel("theme")));
    this.styles = new Styles(pkg.xml(rel("styles")), pkg.xml(rel("numbering")), theme);
    this.count = this.styles.counter();
    this.settings = pkg.xml(rel("settings"));
    this.noteParts = { foot: rel("footnotes"), end: rel("endnotes") };
    for (const [k, n] of [["foot", "footnotePr"], ["end", "endnotePr"]] as const) {
      const f = path(this.settings, n, "numFmt")?.a.val;
      if (f) this.noteFormat[k] = f;
    }
  }

  get styleSheet() {
    return this.styles;
  }

  read(): Doc {
    const { pkg } = this;
    const root = pkg.xml(pkg.main)!;
    const bodyEl = kid(root, "body");
    const lastEl = kid(bodyEl, "sectPr");
    const foot = [...findAll(bodyEl, "footnotePr")].map((e) => kid(e, "numFmt")?.a.val).find(Boolean);
    if (foot) this.noteFormat.foot = foot;
    this.sections = [];
    const body = this.blocks(bodyEl, { part: pkg.main });
    const last = this.section(lastEl);
    const footnotes = this.readNotes("foot");
    const endnotes = this.readNotes("end");
    const fontKinds = new Map<string, string>();
    const fonts = [...pkg.rels(pkg.main).values()].find((r) => r.type.endsWith("/fontTable"))?.target;
    for (const f of kids(fonts ? pkg.xml(fonts) : undefined, "font")) fontKinds.set((f.a.name ?? "").toLowerCase(), kid(f, "family")?.a.val ?? "");
    const core = pkg.xml([...pkg.rels("").values()].find((r) => /core-properties$/.test(r.type))?.target ?? "docProps/core.xml");
    const mode = kids(kid(this.settings, "compat"), "compatSetting").find((c) => c.a.name === "compatibilityMode")?.a.val;
    const bg = kid(root, "background")?.a.color;
    return {
      title: textOf(kid(core, "title")).trim(),
      body,
      last,
      footnotes,
      endnotes,
      media: this.media,
      fontKinds,
      evenOdd: !!on(kid(this.settings, "evenAndOddHeaders")),
      addSpace: !!on(kid(kid(this.settings, "compat"), "doNotUseHTMLParagraphAutoSpacing")),
      mode: Number(mode) || 12,
      tabEvery: twips(kid(this.settings, "defaultTabStop")?.a.val, 36) || 36,
      ...(bg && /^[0-9a-f]{6}$/i.test(bg) && on(kid(this.settings, "displayBackgroundShape")) && { back: bg.toUpperCase() }),
      tracked: this.tracked,
      left: this.left,
    };
  }

  private leave = (what: string) => {
    this.left.set(what, (this.left.get(what) ?? 0) + 1);
  };

  private readNotes(kind: "foot" | "end"): Map<string, Block[]> {
    const out = new Map<string, Block[]>();
    const x = this.noteParts[kind] ? this.pkg.xml(this.noteParts[kind]) : undefined;
    const ids = this.notes[kind];
    for (const n of kids(x, `${kind}note`)) {
      const i = ids.indexOf(n.a.id);
      if (i < 0) continue;
      out.set(n.a.id, this.blocks(n, { part: this.noteParts[kind], note: formatNumber(i + 1, this.noteFormat[kind]) }));
    }
    return out;
  }

  /** Headers and footers carry on from the section before when a section has none. */
  private sections: Section[] = [];

  private section(s: El | undefined): Section {
    const before = this.sections.at(-1);
    const sz = kid(s, "pgSz");
    const m = kid(s, "pgMar");
    const w = twips(sz?.a.w, 612) || 612;
    const h = twips(sz?.a.h, 792) || 792;
    const gutter = twips(m?.a.gutter, 0);
    const margin: Section["margin"] = [twips(m?.a.top, 72), twips(m?.a.right, 72), twips(m?.a.bottom, 72), twips(m?.a.left, 72) + gutter];
    const inner = w - margin[1] - margin[3];
    const c = kid(s, "cols");
    const n = Math.max(1, Math.min(12, Number(c?.a.num) || 1));
    const space = twips(c?.a.space, 36);
    let columns = kids(c, "col").map((k) => ({ w: twips(k.a.w), gap: twips(k.a.space) }));
    if (columns.length < 2 || on({ n: "", a: { val: c?.a.equalWidth ?? "1" }, c: [] })) columns = Array.from({ length: n }, (_, i) => ({ w: (inner - space * (n - 1)) / n, gap: i < n - 1 ? space : 0 }));
    const type = kid(s, "type")?.a.val;
    const out: Section = {
      w, h, margin, gutter,
      headerAt: twips(m?.a.header, 36),
      footerAt: twips(m?.a.footer, 36),
      start: type === "continuous" || type === "oddPage" || type === "evenPage" || type === "nextColumn" ? type : "nextPage",
      columns,
      ...(c?.a.sep && on({ n: "", a: { val: c.a.sep }, c: [] }) && { rule: true }),
      titlePage: !!on(kid(s, "titlePg")),
      header: { ...before?.header },
      footer: { ...before?.footer },
      numbers: { ...(kid(s, "pgNumType")?.a.start !== undefined && { start: Number(kid(s, "pgNumType")!.a.start) }), format: kid(s, "pgNumType")?.a.fmt },
      valign: ({ center: "center", bottom: "bottom" } as const)[kid(s, "vAlign")?.a.val as "center"] ?? "top",
    };
    const pb = kid(s, "pgBorders");
    if (pb) out.borders = { ...readEdges(pb), fromText: pb.a.offsetFrom !== "page" };
    for (const [name, to] of [["headerReference", out.header], ["footerReference", out.footer]] as const)
      for (const r of kids(s, name)) {
        const part = this.pkg.rels(this.pkg.main).get(r.a.id)?.target;
        const x = part && this.pkg.xml(part);
        if (!x) continue;
        const keep = this.fields;
        this.fields = [];
        to[(r.a.type as "default") ?? "default"] = this.blocks(x, { part });
        this.fields = keep;
      }
    this.sections.push(out);
    return out;
  }

  /** Elements that only wrap others. Text that was deleted with changes tracked is left out. */
  private *open(el: El | undefined): Generator<El> {
    for (const k of kids(el)) {
      if (k.n === "sdt") yield* this.open(kid(k, "sdtContent"));
      else if (k.n === "smartTag" || k.n === "customXml") yield* this.open(k);
      else if (k.n === "ins" || k.n === "moveTo") {
        this.tracked = true;
        yield* this.open(k);
      } else if (k.n === "del" || k.n === "moveFrom") this.tracked = true;
      else if (k.n === "AlternateContent") yield* this.open(pickAlternate(k));
      else yield k;
    }
  }

  blocks(el: El | undefined, at: Where): Block[] {
    const out: Block[] = [];
    if (++this.deep < 40)
      for (const k of this.open(el)) {
        if (k.n === "p") {
          const f = kid(kid(k, "pPr"), "framePr");
          const ps = this.para(k, at);
          if (!f || at.table || f.a.dropCap) out.push(...ps);
          else this.frame(f, ps, out);
        }
        else if (k.n === "tbl") {
          const t = this.table(k, at);
          if (t) out.push(t);
        } else if (k.n === "altChunk") this.leave("part from another file");
      }
    this.deep--;
    return out;
  }

  /** Paragraphs in a frame stand in a box of their own, with the text beside it. */
  private frame(f: El, ps: Para[], out: Block[]) {
    const last = out.at(-1);
    const key = JSON.stringify(f.a);
    if (last?.t === "table" && last.frame === key) {
      last.rows[0].cells[0].blocks.push(...ps);
      return;
    }
    const w = twips(f.a.w);
    const x = f.a.xAlign;
    const y = f.a.yAlign;
    const h = twips(f.a.h);
    out.push({
      t: "table",
      frame: key,
      grid: [w],
      pad: 0,
      align: "left",
      indent: 0,
      rows: [{ cells: [{ span: 1, rows: 1, blocks: ps, borders: {}, pad: [0, 0, 0, 0], valign: "top" }], skip: 0, ...(h && { height: { rule: f.a.hRule === "exact" ? "exact" : "atLeast", value: h } }) }],
      place: {
        behind: false,
        h: { from: f.a.hAnchor === "page" ? "page" : f.a.hAnchor === "margin" ? "margin" : "column", ...(x ? { align: x === "center" ? "center" : x === "right" || x === "outside" ? "right" : "left" } : { at: twips(f.a.x) }) },
        v: { from: f.a.vAnchor === "page" ? "page" : f.a.vAnchor === "margin" ? "margin" : "paragraph", ...(y && f.a.vAnchor !== "text" ? { align: y === "center" ? "center" : y === "bottom" || y === "outside" ? "bottom" : "top" } : { at: twips(f.a.y) }) },
        wrap: f.a.wrap === "notBeside" || f.a.wrap === "none" ? "topBottom" : "square",
        dist: [twips(f.a.vSpace), twips(f.a.hSpace), twips(f.a.vSpace), twips(f.a.hSpace)],
      },
    });
  }

  private para(p: El, at: Where): Para[] {
    const pr = kid(p, "pPr");
    const direct = readPara(pr);
    const { props, run } = this.styles.para(direct, at.table);
    const markSet = readRun(kid(pr, "rPr"), this.styles.theme);
    const out: Para = { t: "p", props, items: [], mark: this.styles.run(run, markSet) };
    if (props.num) {
      const n = this.count(props.num.id, props.num.level);
      if (n && !(n.level.format === "none" && !n.text)) {
        const lp = this.styles.run(mergeRun(mergeRun(run, { ...markSet, underline: undefined, back: undefined }), n.level.run), {});
        const bullet = n.level.format === "bullet";
        const text = isSymbolFont(lp.font) ? fromSymbolFont(n.text, lp.font) : n.text.replace(/[\uf000-\uf0ff]/g, (c) => fromSymbolFont(c, "Symbol"));
        out.label = { text, props: { ...lp, hidden: undefined }, suffix: n.level.suffix, align: n.level.align, bullet };
      }
    }
    this.inlines(p, out, run, at, undefined);
    const s = kid(pr, "sectPr");
    if (s) out.section = this.section(s);
    return [out];
  }

  private inlines(el: El | undefined, out: Para, base: RunSet, at: Where, link: string | undefined) {
    for (const k of this.open(el)) {
      switch (k.n) {
        case "r": this.runEl(k, out, base, at, link); break;
        case "hyperlink": {
          const r = k.a.id ? this.pkg.rels(at.part).get(k.a.id) : undefined;
          const to = r?.external ? r.target + (k.a.anchor ? `#${k.a.anchor}` : "") : k.a.anchor ? `#${k.a.anchor}` : undefined;
          this.inlines(k, out, base, at, to ?? link);
          break;
        }
        case "fldSimple": {
          const f = this.field(k.a.instr ?? "");
          if (f.kind && this.shown()) out.items.push({ t: "field", kind: f.kind, props: this.styles.run(base, readRun(kid(kids(k, "r")[0], "rPr"), this.styles.theme)) });
          else this.inlines(k, out, base, at, f.link ?? link);
          break;
        }
        case "bookmarkStart": if (k.a.name && k.a.name !== "_GoBack") (out.marks ??= []).push(k.a.name); break;
        case "oMath":
        case "oMathPara": {
          const props = this.styles.run(base, {});
          for (const m of mathPieces(k)) out.items.push({ t: "text", text: m.text, props: { ...props, font: "Cambria Math", italic: !!m.italic, ...(m.vert && { vert: m.vert }) } });
          this.leave("equation as plain text");
          if (k.n === "oMathPara" && out.items.every((i) => i.t === "text" && i.props.font === "Cambria Math")) out.props = { ...out.props, align: "center" };
          break;
        }
      }
    }
  }

  private shown() {
    return this.fields.every((f) => f.shows === "result" && !f.mute);
  }

  private field(code: string): Field {
    const c = code.trim();
    const name = /^\\?([A-Za-z]+)/.exec(c)?.[1].toUpperCase() ?? "";
    const f: Field = { code: c, shows: "code" };
    if (name === "PAGE") f.kind = "page";
    else if (name === "NUMPAGES") f.kind = "pages";
    else if (name === "SECTIONPAGES") f.kind = "sectionPages";
    else if (name === "HYPERLINK") {
      const anchor = /\\l\s+"([^"]+)"/.exec(c)?.[1];
      const url = /^HYPERLINK\s+"([^"]+)"/i.exec(c)?.[1];
      f.link = url ? url + (anchor ? `#${anchor}` : "") : anchor ? `#${anchor}` : undefined;
    }
    return f;
  }

  private runEl(r: El, out: Para, base: RunSet, at: Where, link0: string | undefined) {
    const set = readRun(kid(r, "rPr"), this.styles.theme);
    const props = this.styles.run(base, set);
    const link = this.fields.findLast((f) => f.link)?.link ?? link0;
    const L = link ? { link } : {};
    const text = (s: string) => {
      if (!s || props.hidden || !this.shown()) return;
      const t = isSymbolFont(props.font) ? fromSymbolFont(s, props.font) : s.replace(/[\uf000-\uf0ff]/g, (c) => fromSymbolFont(c, "Symbol"));
      const last = out.items.at(-1);
      if (last?.t === "text" && last.link === link && same(last.props, props)) last.text += t;
      else out.items.push({ t: "text", text: t, props, ...L });
    };
    for (const k of this.open(r)) {
      switch (k.n) {
        case "t": text(textOf(k).replace(/[\r\n\t]+/g, " ")); break;
        case "tab": case "ptab": if (!props.hidden && this.shown()) out.items.push({ t: "tab", props }); break;
        case "br": case "cr": if (!props.hidden && this.shown()) out.items.push({ t: "break", kind: k.a.type === "page" ? "page" : k.a.type === "column" ? "column" : "line", props }); break;
        case "noBreakHyphen": text("\u2011"); break;
        case "softHyphen": text("\u00ad"); break;
        case "sym": {
          const c = parseInt(k.a.char ?? "", 16);
          if (c) text(isSymbolFont(k.a.font ?? "") ? fromSymbolFont(String.fromCharCode(c), k.a.font) : String.fromCharCode(c >= 0xf000 && c < 0xf100 ? c - 0xf000 : c));
          break;
        }
        case "fldChar": {
          if (k.a.fldCharType === "begin") {
            const box = path(k, "ffData", "checkBox");
            this.fields.push({ code: "", shows: "code", ...(box && { check: on(kid(box, "checked")) ?? on(kid(box, "default")) ?? false }) });
          } else if (k.a.fldCharType === "separate") {
            const f = this.fields.at(-1);
            if (!f) break;
            Object.assign(f, this.field(f.code), { shows: "result", check: f.check });
            if (f.check !== undefined) {
              text(f.check ? "☒" : "☐");
              f.mute = f.done = true;
            }
            if (f.kind) {
              if (this.shown()) out.items.push({ t: "field", kind: f.kind, props, ...(/\*\s*roman/.test(f.code) ? { format: /ROMAN/.test(f.code) ? "upperRoman" : "lowerRoman" } : {}) });
              f.mute = f.done = true;
            }
          } else if (k.a.fldCharType === "end") {
            const f = this.fields.pop();
            if (!f || f.done) break;
            const g = f.kind ? f : this.field(f.code);
            if (g.kind && f.shows === "code" && this.shown()) out.items.push({ t: "field", kind: g.kind, props });
            if (f.check !== undefined && f.shows === "code") text(f.check ? "☒" : "☐");
          }
          break;
        }
        case "instrText": { const f = this.fields.at(-1); if (f?.shows === "code") f.code += textOf(k); break; }
        case "footnoteReference": case "endnoteReference": {
          if (!this.shown()) break;
          const kind = k.n === "footnoteReference" ? "foot" : "end";
          const ids = this.notes[kind];
          const own = !!k.a.customMarkFollows;
          if (!ids.includes(k.a.id)) ids.push(k.a.id);
          out.items.push({ t: "note", kind, id: k.a.id, label: own ? "" : formatNumber(ids.indexOf(k.a.id) + 1, this.noteFormat[kind]), props });
          break;
        }
        case "footnoteRef": case "endnoteRef": text(at.note ?? ""); break;
        case "drawing": this.draw(readDrawing(k, this.context(at)), out, props, link); break;
        case "pict": case "object": {
          this.draw(readVml(k, this.context(at)), out, props, link);
          break;
        }
        case "ruby": this.inlines(kid(k, "rubyBase"), out, base, at, link); break;
      }
    }
  }

  private draw(d: Drawing | null, out: Para, props: RunProps, link: string | undefined) {
    if (!d || props.hidden || !this.shown()) return;
    const parts = d.parts.flatMap((p) => (p.picture ? this.picture(p) : [p]));
    out.items.push({ ...d, parts, props, ...(link && { link }) });
  }

  /** A picture's place in the page. Old Windows drawings become shapes and text. */
  private picture(p: Part): Part[] {
    const { ref } = p.picture!;
    const mime = this.pkg.mime(ref);
    const bytes = this.pkg.parts.get(ref);
    if (/emf$/i.test(ref) || /emf/.test(mime)) {
      let n = 0;
      const parts = bytes && emfParts(bytes, p.w, p.h, (png) => {
        const name = `${ref}#${++n}`;
        this.media.set(name, { bytes: png, mime: "image/png", name });
        return name;
      });
      if (parts) return [{ ...p, picture: undefined, parts }];
    }
    if (/\.(emf|wmf|wmz|emz)$/i.test(ref)) {
      this.leave("picture in an old Windows format");
      return [];
    }
    this.keep(ref);
    return [p];
  }

  private keep(ref: string) {
    const bytes = this.pkg.parts.get(ref);
    if (bytes && !this.media.has(ref)) this.media.set(ref, { bytes, mime: this.pkg.mime(ref), name: ref.split("/").pop()! });
  }

  private context(at: Where): DrawContext {
    const rels = this.pkg.rels(at.part);
    return {
      theme: this.styles.theme,
      target: (id) => { const r = id ? rels.get(id) : undefined; return r && !r.external ? r.target : undefined; },
      xml: (p) => this.pkg.xml(p),
      diagram: (id) => {
        const data = id && rels.get(id)?.target;
        const ext = data && findAll(this.pkg.xml(data), "dataModelExt")[0]?.a.relId;
        const t = ext && rels.get(ext)?.target;
        return t ? this.pkg.xml(t) : undefined;
      },
      blocks: (el) => {
        const keep = this.fields;
        this.fields = [];
        const b = this.blocks(el, { part: at.part });
        this.fields = keep;
        return b;
      },
      leave: this.leave,
    };
  }

  private table(t: El, at: Where): Table | null {
    const pr = kid(t, "tblPr");
    const st = this.styles.table(kid(pr, "tblStyle")?.a.val);
    const look = kid(pr, "tblLook");
    const bits = parseInt(look?.a.val ?? "04A0", 16);
    const flag = (k: string, bit: number) => (look?.a[k] !== undefined ? /^(1|true|on)$/.test(look.a[k]) : !!(bits & bit));
    const use = { firstRow: flag("firstRow", 0x20), lastRow: flag("lastRow", 0x40), firstCol: flag("firstColumn", 0x80), lastCol: flag("lastColumn", 0x100), rows: !flag("noHBand", 0x200), cols: !flag("noVBand", 0x400) };
    const own = readEdges(kid(pr, "tblBorders"));
    const all: Edges = { ...st.borders, ...own };
    const margin = (el: El | undefined, base: [number, number, number, number]): [number, number, number, number] => {
      const g = (...n: string[]) => n.map((x) => kid(el, x)).find(Boolean);
      const v = (e: El | undefined, b: number) => (e ? twips(e.a.w, b) : b);
      return [v(g("top"), base[0]), v(g("right", "end"), base[1]), v(g("bottom"), base[2]), v(g("left", "start"), base[3])];
    };
    const pad = margin(kid(pr, "tblCellMar"), margin(st.tableEl, [0, 5.4, 0, 5.4]));
    const grid = kids(kid(t, "tblGrid"), "gridCol").map((c) => twips(c.a.w));
    const trs: El[] = [...this.open(t)].filter((k) => k.n === "tr" && !kid(kid(k, "trPr"), "del"));
    if (!trs.length) return null;
    interface Slot { cell: Cell; col: number; merge?: "start" | "go"; tc: El; width?: number }
    const rows: { slots: Slot[]; row: Row }[] = [];
    trs.forEach((tr, ri) => {
      const tp = kid(tr, "trPr");
      const h = kid(tp, "trHeight");
      const skip = Number(kid(tp, "gridBefore")?.a.val) || 0;
      const row: Row = { cells: [], skip, ...(h && twips(h.a.val) > 0 && { height: { rule: h.a.hRule === "exact" ? "exact" : "atLeast", value: twips(h.a.val) } }), ...(on(kid(tp, "tblHeader")) && { header: true }), ...(on(kid(tp, "cantSplit")) && { whole: true }) };
      let col = skip;
      const tcs = [...this.open(tr)].filter((k) => k.n === "tc");
      const slots = tcs.map((tc, ci): Slot => {
        const cp = kid(tc, "tcPr");
        const span = Math.max(1, Number(kid(cp, "gridSpan")?.a.val) || 1);
        const vm = kid(cp, "vMerge");
        const parts = conditions(use, ri, trs.length, ci, tcs.length, st);
        const looks = { para: st.para, run: st.run };
        for (const k of parts) {
          const c = st.parts.get(k)!;
          looks.para = { ...looks.para, ...strip(c.para) };
          looks.run = mergeRun(looks.run, c.run);
        }
        const inner = parts.map((k) => st.parts.get(k)!.cellEl);
        const back = [kid(cp, "shd"), ...inner.toReversed().map((e) => kid(e, "shd")), kid(st.cellEl, "shd"), kid(pr, "shd")].map(shade).find((x) => x !== undefined);
        const borders: Edges = {};
        for (const k of parts) {
          const b = st.parts.get(k)!.borders;
          if (b && !own) Object.assign(borders, edgePart(b, k, ri, trs.length, ci, tcs.length, st));
        }
        Object.assign(borders, readEdges(kid(cp, "tcBorders")));
        const dir = kid(cp, "textDirection")?.a.val;
        const va = kid(cp, "vAlign")?.a.val ?? inner.toReversed().map((e) => kid(e, "vAlign")?.a.val).find(Boolean);
        const w = kid(cp, "tcW");
        const cell: Cell = {
          span,
          rows: 1,
          blocks: vm && (vm.a.val ?? "continue") === "continue" ? [] : this.blocks(tc, { part: at.part, note: at.note, table: looks }),
          ...(back && { back }),
          borders,
          pad: margin(kid(cp, "tcMar"), pad),
          valign: va === "center" ? "center" : va === "bottom" ? "bottom" : "top",
          ...(dir && /^btLr/.test(dir) ? { turn: "up" as const } : dir && /^tb(Rl|V)/.test(dir) ? { turn: "down" as const } : {}),
        };
        const s: Slot = { cell, col, tc, ...(vm && { merge: (vm.a.val ?? "continue") === "continue" ? "go" : "start" }), ...(w && w.a.type !== "pct" && w.a.type !== "auto" && { width: twips(w.a.w) }) };
        col += span;
        return s;
      });
      row.cells = slots.map((s) => s.cell);
      rows.push({ slots, row });
    });
    // Columns: what the file says, or worked out from the cells.
    const cols = Math.max(grid.length, ...rows.map((r) => r.slots.reduce((a, s) => Math.max(a, s.col + s.cell.span), 0)));
    while (grid.length < cols) grid.push(0);
    // Word keeps the grid up to date. Other programs don't, so widths of whole cells fill in for empty columns.
    if (grid.some((g) => !g))
      for (const r of rows) for (const s of r.slots) if (s.cell.span === 1 && s.width && !grid[s.col]) grid[s.col] = s.width;
    if (kid(pr, "tblLayout")?.a.type === "fixed" || !kid(t, "tblGrid")) {
      const full = rows.find((r) => r.slots.every((s) => s.cell.span === 1 && s.width) && r.slots.length === cols);
      if (full) full.slots.forEach((s) => (grid[s.col] = s.width!));
    }
    // Cells that run on below: the first one gets the number of rows, the others none.
    rows.forEach((r, ri) => {
      for (const s of r.slots) {
        if (s.merge === "go") {
          const up = rows.slice(0, ri).toReversed();
          let owner: Slot | undefined;
          for (const u of up) {
            const x = u.slots.find((o) => o.col === s.col);
            if (!x) break;
            if (x.merge !== "go") { if (x.merge === "start") owner = x; break; }
          }
          if (owner) { owner.cell.rows++; s.cell.rows = 0; owner.cell.borders = { ...owner.cell.borders, ...(s.cell.borders.bottom && { bottom: s.cell.borders.bottom }) }; }
          else s.cell.blocks = this.blocks(s.tc, { part: at.part, table: { para: st.para, run: st.run } });
        }
      }
    });
    // Each cell's own lines, then the table's: outside lines at the edge, inside lines between cells.
    rows.forEach((r, ri) => {
      for (const s of r.slots) {
        const b = s.cell.borders;
        const lastRow = ri + Math.max(1, s.cell.rows) >= rows.length;
        const lastCol = s.col + s.cell.span >= cols || s === r.slots.at(-1);
        const def = (k: keyof Edges, e: Edge | undefined) => { if (!b[k] && e) b[k] = e; };
        def("top", ri === 0 ? all.top : all.insideH);
        def("bottom", lastRow ? all.bottom : all.insideH);
        def("left", s.col === 0 ? all.left : all.insideV);
        def("right", lastCol ? all.right : all.insideV);
      }
    });
    const ind = kid(pr, "tblInd");
    const jc = kid(pr, "jc")?.a.val;
    const cs = kid(pr, "tblCellSpacing") ?? kid(kid(trs[0], "trPr"), "tblCellSpacing");
    const tw = kid(pr, "tblW");
    const out: Table = { t: "table", pad: pad[3], grid, rows: rows.map((r) => r.row), align: jc === "center" ? "center" : jc === "right" || jc === "end" ? "right" : "left", indent: ind ? twips(ind.a.w) : 0 };
    if (cs && twips(cs.a.w)) out.spacing = twips(cs.a.w);
    if (tw?.a.type === "pct") out.pct = (/%$/.test(tw.a.w ?? "") ? Number.parseFloat(tw.a.w) : Number(tw.a.w) / 50) / 100;
    if (tw?.a.type === "auto" || !tw) out.auto = kid(pr, "tblLayout")?.a.type !== "fixed";
    const f = kid(pr, "tblpPr");
    if (f && !at.table) {
      const xa = f.a.tblpXSpec;
      const ya = f.a.tblpYSpec;
      out.place = {
        behind: false,
        h: { from: f.a.horzAnchor === "page" ? "page" : f.a.horzAnchor === "margin" ? "margin" : "column", ...(xa ? { align: xa === "center" ? "center" : xa === "right" || xa === "outside" ? "right" : "left" } : { at: twips(f.a.tblpX) }) },
        v: { from: f.a.vertAnchor === "page" ? "page" : f.a.vertAnchor === "text" ? "paragraph" : "margin", ...(ya ? { align: ya === "center" ? "center" : ya === "bottom" || ya === "outside" ? "bottom" : "top" } : { at: twips(f.a.tblpY) }) },
        wrap: "square",
        dist: [twips(f.a.topFromText), twips(f.a.rightFromText), twips(f.a.bottomFromText), twips(f.a.leftFromText)],
      };
    }
    return out;
  }
}

const strip = <T extends object>(o: T): Partial<T> => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
const same = (a: RunProps, b: RunProps) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** The parts of a table style a cell takes, the strongest last. */
function conditions(use: { firstRow: boolean; lastRow: boolean; firstCol: boolean; lastCol: boolean; rows: boolean; cols: boolean }, r: number, rows: number, c: number, cols: number, st: TableStyle): string[] {
  const o: string[] = [];
  const fr = use.firstRow && r === 0;
  const lr = use.lastRow && r === rows - 1 && !fr;
  const fc = use.firstCol && c === 0;
  const lc = use.lastCol && c === cols - 1 && !fc;
  if (use.cols && !fc && !lc) o.push(Math.floor((c - (use.firstCol ? 1 : 0)) / st.bandCols) % 2 ? "band2Vert" : "band1Vert");
  if (use.rows && !fr && !lr) o.push(Math.floor((r - (use.firstRow ? 1 : 0)) / st.bandRows) % 2 ? "band2Horz" : "band1Horz");
  if (lc) o.push("lastCol");
  if (fc) o.push("firstCol");
  if (lr) o.push("lastRow");
  if (fr) o.push("firstRow");
  if (fr && fc) o.push("nwCell");
  if (fr && lc) o.push("neCell");
  if (lr && fc) o.push("swCell");
  if (lr && lc) o.push("seCell");
  return o.filter((k) => st.parts.has(k));
}

/** The lines one part of a table style gives a cell. Its outside lines go round the part, not round each cell. */
function edgePart(b: Edges, part: string, r: number, rows: number, c: number, cols: number, st: TableStyle): Edges {
  const isRow = /Row|Horz/.test(part);
  const isCol = /Col|Vert/.test(part);
  const o: Edges = {};
  const band = part.endsWith("Horz") && st.bandRows > 1;
  if (b.top && (!isCol || r === 0) && !band) o.top = b.top;
  if (b.bottom && (!isCol || r === rows - 1) && !band) o.bottom = b.bottom;
  if (isCol && b.insideH) { if (r > 0) o.top = b.insideH; if (r < rows - 1) o.bottom = b.insideH; }
  if (b.left && (!isRow || c === 0)) o.left = b.left;
  if (b.right && (!isRow || c === cols - 1)) o.right = b.right;
  if (isRow && b.insideV) { if (c > 0) o.left = b.insideV; if (c < cols - 1) o.right = b.insideV; }
  return o;
}
