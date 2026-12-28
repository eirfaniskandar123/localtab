/**
 * Puts Word files one after another in one file. Text, pictures, lists, tables, notes and headers come across as Word wrote
 * them. Only the names and numbers that two files can share, such as style names, change.
 */
import { on, openFile, WordFile } from "./file";
import { WordError } from "./package";
import { attr, child, dropAttr, each, escapeXml, isTag, type Node, parseRaw, root, setAttr, type Tag, tags, words, writeRaw } from "./raw";

export interface MergeOptions {
  /** Each file keeps its own fonts and headings, or all take those of the first file. */
  look: "own" | "first";
  /** Where the next file starts. */
  start: "page" | "flow";
}
export interface Merged {
  bytes: Uint8Array;
  /** It has a table of contents, whose page numbers are now old. */
  contents: boolean;
  /** The first file only lets people read it, comment or fill in a form, and so does this one. */
  locked: boolean;
}

const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.";
/** Parts a file has one of. These are joined, or left out, but never copied whole. */
const SINGLE = /\/(styles|stylesWithEffects|settings|webSettings|fontTable|theme|numbering|footnotes|endnotes|comments\w*|people|glossaryDocument|customXml|vbaProject|wordVbaData|keyMapCustomizations|attachedToolbars|documenttasks)$/i;

const make = (xml: string) => root(parseRaw(xml))!;
const copy = (t: Tag): Tag => ({ ...t, kids: t.kids.map((k) => (isTag(k) ? copy(k) : k)) });
/** Gives a tag that closes itself room for what goes in it. */
function openUp(t: Tag): Tag {
  if (!t.close) {
    t.open = t.open.replace(/\s*\/>$/, ">");
    t.close = `</${t.name}>`;
  }
  return t;
}
const push = (t: Tag, ...kids: Node[]) => void openUp(t).kids.push(...kids);
/** A tag inside this one, made when it isn't there. */
function need(t: Tag, name: string, first = false): Tag {
  const had = child(t, name);
  if (had) return had;
  const fresh = make(`<${name}></${name}>`);
  if (first) openUp(t).kids.unshift(fresh);
  else push(t, fresh);
  return fresh;
}
const num = (t: Tag, name: string) => Number(attr(t, name) ?? NaN);
const most = (list: number[]) => list.reduce((a, b) => (b > a ? b : a), 0);

const RPR = "rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof snapToGrid vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign rtl cs em lang eastAsianLayout specVanish oMath".split(" ");
const PPR = "pStyle keepNext keepLines pageBreakBefore framePr widowControl numPr suppressLineNumbers pBdr shd tabs suppressAutoHyphens kinsoku wordWrap overflowPunct topLinePunct autoSpaceDE autoSpaceDN bidi adjustRightInd snapToGrid spacing ind contextualSpacing mirrorIndents suppressOverlap jc textDirection textAlignment textboxTightWrap outlineLvl divId cnfStyle rPr sectPr pPrChange".split(" ");
/** Word wants these in one fixed order. */
function inOrder(t: Tag, order: string[]) {
  const at = (n: Node) => {
    const i = isTag(n) ? order.indexOf(n.name.slice(2)) : -1;
    return i < 0 ? order.length : i;
  };
  t.kids = t.kids.filter(isTag).sort((a, b) => at(a) - at(b));
}

/** A file, with what merging needs to know about it. */
class Side {
  body: Tag;
  top: Tag;
  constructor(readonly f: WordFile) {
    const main = f.parts.get(f.main);
    const top = main && root(main.nodes);
    const body = top && child(top, "w:body");
    if (!main || !body || main.w !== "w:" || /purl\.oclc\.org/.test(top.open)) throw new WordError("it’s saved in a way that can’t be joined. Open it in Word, save it as a normal .docx and try again");
    this.body = openUp(body);
    this.top = top;
  }
  /** The path of the one part of this kind. */
  one(kind: string): string | undefined {
    const l = this.f.links().find((q) => q.from === this.f.main && q.type.endsWith(`/${kind}`));
    return l && this.f.parts.has(l.to) ? l.to : undefined;
  }
  part(kind: string): Tag | undefined {
    const p = this.one(kind);
    return p ? this.f.top(p) : undefined;
  }
  /** The part of this kind, made with this first tag when the file has none. */
  must(kind: string, like: string): { path: string; top: Tag } {
    const had = this.one(kind);
    if (had) return { path: had, top: openUp(this.f.top(had)!) };
    const path = this.f.free(`word/${kind}.xml`);
    this.f.put(path, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${like}`, `${TYPE}${kind}+xml`);
    this.f.link(this.f.main, `${REL}/${kind}`, path);
    return { path, top: openUp(this.f.top(path)!) };
  }
  sections(): Tag[] {
    const out: Tag[] = [];
    const walk = (t: Tag) => {
      for (const k of tags(t)) {
        if (k.name === "w:p") {
          const s = child(child(k, "w:pPr"), "w:sectPr");
          if (s) out.push(s);
        } else if (k.name === "w:sectPr") out.push(k);
        else if (k.name === "w:sdt" || k.name === "w:sdtContent" || k.name === "w:customXml") walk(k);
      }
    };
    walk(this.body);
    return out;
  }
}

/** The place of the file that can't be joined, when a merge fails. */
export const failedAt = (e: unknown): number | undefined => (e as { at?: number } | undefined)?.at;

export async function mergeWord(files: Uint8Array[], o: MergeOptions): Promise<Merged> {
  const at = async <T>(i: number, f: () => Promise<T>) => {
    try {
      return await f();
    } catch (e) {
      throw Object.assign(e instanceof Error ? e : new Error(String(e)), { at: i });
    }
  };
  const base = await at(0, async () => new Side(await openFile(files[0])));
  if (!child(base.body, "w:sectPr")) push(base.body, make("<w:sectPr></w:sectPr>"));
  for (let i = 1; i < files.length; i++) await at(i, async () => new Join(base, new Side(await openFile(files[i])), i + 1, o).run());
  // Whatever the first file was, a template or a file with macros, this one is a normal .docx. Word opens no other kind under that name.
  base.f.setType(base.f.main, `${TYPE}document.main+xml`);
  base.f.unlink((l) => /\/(digital-signature\/origin|vbaProject|keyMapCustomizations|attachedToolbars)$/i.test(l.type));
  base.f.sweep();
  let contents = false;
  each([base.body], (t) => {
    const simple = t.name === "w:fldSimple";
    const says = simple ? (attr(t, "w:instr") ?? "") : /instrText$/.test(t.name) ? words(t) : "";
    if (!/^\s*TOC\b/i.test(says)) return;
    contents = true;
    // Headings that got a name of their own are only found by their level, which this switch asks for.
    if (o.look !== "own" || !/\\o\b/i.test(says) || /\\u\b/i.test(says)) return;
    if (simple) setAttr(t, "w:instr", `${says.trimEnd()} \\u `);
    else t.kids = t.kids.map((n) => (isTag(n) ? n : n.replace(/\bTOC\b/i, "TOC \\u")));
  });
  const lock = child(base.part("settings"), "w:documentProtection");
  return { bytes: await base.f.zip(), contents, locked: !!lock && /^(1|true|on)$/.test(attr(lock, "w:enforcement") ?? "") && attr(lock, "w:edit") !== "none" };
}

class Join {
  private made = new Map<string, string>();
  constructor(
    private a: Side,
    private b: Side,
    /** The place of the new file, from 2. It goes behind names that both files use. */
    private k: number,
    private o: MergeOptions,
  ) {}

  run() {
    const { a, b } = this;
    this.tidy();
    const own = this.o.look === "own";
    const themes = own && this.untheme();
    this.styles(own, themes);
    this.lists();
    for (const kind of ["footnote", "endnote", "comment"] as const) this.notes(kind);
    this.marks();
    this.sections();
    // Everything the text points to comes along.
    this.bring(b.f.main, a.f.main, [b.body]);
    this.names(a.top, b.top);
    const last = a.body.kids.findLastIndex((n) => isTag(n) && n.name === "w:sectPr");
    a.body.kids.splice(last, 1, ...b.body.kids);
  }

  private each(f: (t: Tag) => void) {
    for (const p of this.b.f.word) each(p.nodes, f);
  }

  private tidy() {
    let shape = this.k * 10_000;
    // Word doesn't open a file in the way of Word 2003 when it has a picture control. The picture itself is fine.
    const mode = tags(child(this.a.part("settings"), "w:compat"), "w:compatSetting").find((t) => attr(t, "w:name") === "compatibilityMode");
    const old = !(mode && num(mode, "w:val") >= 12);
    this.each((t) => {
      if (/rsid|w14:(paraId|textId)/.test(t.open)) t.open = t.open.replace(/\s(?:[\w.-]+:rsid\w*|w14:paraId|w14:textId)\s*=\s*("[^"]*"|'[^']*')/g, "");
      if (t.name === "wp:docPr") setAttr(t, "id", String(shape++));
      // The data that fills these stays behind. Their words are in the text too.
      if (t.name === "w:sdtPr") t.kids = t.kids.filter((k) => !isTag(k) || !(/^(w:id|w15:dataBinding|w:dataBinding)$/.test(k.name) || (old && k.name === "w:picture")));
    });
  }

  /** When the files have other theme fonts and colours, those of the new file are written out in full. */
  private untheme(): boolean {
    const { a, b } = this;
    const [x, y] = [a.part("theme"), b.part("theme")];
    const pick = (t: Tag | undefined, n: string) => child(child(t, "a:themeElements"), n);
    const flat = (t: Tag | undefined) => (t ? t.kids.map((n) => (isTag(n) ? writeRaw([n]) : "")).join("") : "");
    if (!y || (flat(pick(x, "a:clrScheme")) === flat(pick(y, "a:clrScheme")) && flat(pick(x, "a:fontScheme")) === flat(pick(y, "a:fontScheme")))) return !!x !== !!y;
    const face = (which: string, kind: string) => {
      const t = child(child(pick(y, "a:fontScheme"), `a:${which}Font`), `a:${kind}`);
      return t && attr(t, "typeface");
    };
    const colours = new Map<string, string>();
    for (const c of tags(pick(y, "a:clrScheme"))) {
      const v = tags(c)[0];
      const hex = v && (attr(v, "lastClr") ?? attr(v, "val"));
      if (hex && /^[\da-f]{6}$/i.test(hex)) colours.set(c.name.slice(2), hex);
    }
    const alias: Record<string, string> = { tx1: "dk1", tx2: "dk2", bg1: "lt1", bg2: "lt2" };
    const paint = (t: Tag) => {
      if (t.name !== "a:schemeClr") return;
      const v = attr(t, "val") ?? "";
      const hex = colours.get(alias[v] ?? v);
      if (!hex) return;
      t.open = t.open.replace("a:schemeClr", "a:srgbClr");
      t.close = t.close.replace("a:schemeClr", "a:srgbClr");
      t.name = "a:srgbClr";
      setAttr(t, "val", hex);
    };
    for (const p of b.f.parts.values()) if (!p.path.endsWith(".rels") && !/\/theme\//.test(p.path)) each(p.nodes, paint);
    this.each((t) => {
      if (t.name === "w:rFonts")
        for (const [theme, plain, kind] of [["w:asciiTheme", "w:ascii", "latin"], ["w:hAnsiTheme", "w:hAnsi", "latin"], ["w:eastAsiaTheme", "w:eastAsia", "ea"], ["w:cstheme", "w:cs", "cs"]]) {
          const v = attr(t, theme);
          if (!v) continue;
          const f = face(v.startsWith("major") ? "major" : "minor", kind);
          dropAttr(t, theme);
          if (f) setAttr(t, plain, f);
        }
      else if (t.open.includes("theme")) t.open = t.open.replace(/\sw:theme(?:Color|Tint|Shade|Fill|FillTint|FillShade)\s*=\s*"[^"]*"/g, "");
    });
    return true;
  }

  private styles(own: boolean, themes: boolean) {
    const { a, b, k } = this;
    const at = a.must("styles", '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"></w:styles>').top;
    const bt = b.must("styles", '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"></w:styles>').top;
    const id = (s: Tag) => attr(s, "w:styleId") ?? "";
    const name = (s: Tag) => attr(child(s, "w:name") ?? s, "w:val")?.toLowerCase() ?? id(s).toLowerCase();
    const type = (s: Tag) => attr(s, "w:type") ?? "paragraph";
    const isDefault = (s: Tag) => /^(1|true|on)$/.test(attr(s, "w:default") ?? "0");
    const ref = (s: Tag, n: string) => attr(child(s, `w:${n}`) ?? s, "w:val");
    // Some files don't say which style is the usual one. Then it's the one called Normal, and without that, Word writes in 12 points.
    for (const t of [at, bt]) {
      const all = tags(t, "w:style").filter((s) => type(s) === "paragraph");
      if (all.some(isDefault)) continue;
      const normal = all.find((s) => name(s) === "normal");
      if (normal) setAttr(normal, "w:default", "1");
      else push(t, make(`<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/>${child(t, "w:docDefaults") ? "" : '<w:rPr><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr>'}</w:style>`));
    }
    const [olds, news] = [tags(at, "w:style"), tags(bt, "w:style")];
    const oldId = new Map(olds.map((s) => [id(s), s]));
    // Names in the merged file, with those it gets here. The first file can be a merged one itself, and then "heading 1 (2)" is taken.
    const taken = new Set(olds.map(name));
    const ids = new Set(oldId.keys());
    const freshId = (from: string) => {
      let to = `${from}_${k}`;
      while (ids.has(to)) to += "x";
      ids.add(to);
      return to;
    };
    const renamed = new Map<string, string>();
    const rename = (s: Tag) => {
      const label = need(s, "w:name", true);
      const was = attr(label, "w:val") ?? id(s);
      let to = was;
      for (let n = k; taken.has(to.toLowerCase()); n++) to = `${was.replace(/ \(\d+\)$/, "")} (${n})`;
      taken.add(to.toLowerCase());
      if (to === was) return;
      setAttr(label, "w:val", to);
      renamed.set(was.toLowerCase(), to);
    };
    const flat = (t: Tag | undefined) => (t ? writeRaw([t]).replace(/\s[\w.-]+:rsid\w*="[^"]*"|<w:rsid [^>]*>/g, "").replace(/>\s+</g, "><") : "");
    const defaults = (t: Tag, which: "r" | "p") => child(child(child(t, "w:docDefaults"), `w:${which}PrDefault`), `w:${which}Pr`);
    const map = new Map<string, string>();
    const add: Tag[] = [];
    const base = news.find((s) => type(s) === "paragraph" && isDefault(s))!;
    const baseTable = news.find((s) => type(s) === "table" && isDefault(s));

    if (own) {
      const alike = !themes && flat(defaults(at, "r")) === flat(defaults(bt, "r")) && flat(defaults(at, "p")) === flat(defaults(bt, "p"));
      // A style is shared when it, and all it leans on, is the same in both files.
      const same = new Set(alike ? news.filter((s) => oldId.has(id(s)) && flat(oldId.get(id(s))) === flat(s)).map(id) : []);
      for (let n = -1; n !== same.size; ) {
        n = same.size;
        for (const s of news) if (same.has(id(s)) && [ref(s, "basedOn"), ref(s, "link")].some((r) => r && !same.has(r))) same.delete(id(s));
      }
      for (const s of news) {
        if (same.has(id(s))) continue;
        map.set(id(s), freshId(id(s)));
        rename(s);
        add.push(s);
      }
      // These styles took the general look of their own file. Now it's written in them.
      if (!alike) {
        this.tables(news, base);
        const all = new Set(news.map(id));
        for (const s of add) if (type(s) === "paragraph" && !all.has(ref(s, "basedOn") ?? "")) for (const w of ["r", "p"] as const) this.fold(s, w, defaults(bt, w), defaults(at, w));
      }
    } else {
      const byName = new Map(olds.map((s) => [`${type(s)} ${name(s)}`, id(s)]));
      const first = olds.find((s) => type(s) === "paragraph" && isDefault(s));
      for (const s of news) {
        const to = s === base && first ? id(first) : byName.get(`${type(s)} ${name(s)}`);
        if (to !== undefined) map.set(id(s), to);
        else {
          const free = !ids.has(id(s));
          if (free) ids.add(id(s));
          map.set(id(s), free ? id(s) : freshId(id(s)));
          rename(s);
          add.push(s);
        }
      }
    }
    if (renamed.size) this.fields(renamed);
    const plain = map.get(id(base));
    this.each((t) => {
      if (/^w:(pStyle|rStyle|tblStyle|basedOn|next|link|styleLink|numStyleLink)$/.test(t.name)) {
        const to = map.get(attr(t, "w:val") ?? "");
        if (to !== undefined) setAttr(t, "w:val", to);
      }
    });
    for (const s of add) {
      setAttr(s, "w:styleId", map.get(id(s))!);
      dropAttr(s, "w:default");
    }
    // Text without a style took the usual one of its file.
    if (own && plain !== undefined)
      this.text((t) => {
        if (t.name === "w:p") {
          const pr = need(t, "w:pPr", true);
          if (!child(pr, "w:pStyle")) openUp(pr).kids.unshift(make(`<w:pStyle w:val="${escapeXml(plain)}"/>`));
        }
        if (t.name === "w:tbl" && baseTable && map.has(id(baseTable))) {
          const pr = need(t, "w:tblPr", true);
          if (!child(pr, "w:tblStyle")) openUp(pr).kids.unshift(make(`<w:tblStyle w:val="${escapeXml(map.get(id(baseTable))!)}"/>`));
        }
      });
    this.names(at, bt);
    push(at, ...add);
  }

  /** Fields that name a style, such as the chapter title in a header, get its new name. */
  private fields(renamed: Map<string, string>) {
    const swap = (s: string) => {
      const ref = /^(\s*STYLEREF\s+)("[^"]*"|\S+)/i.exec(s);
      if (ref) {
        const was = ref[2].replace(/"/g, "");
        const to = renamed.get((/^[1-9]$/.test(was) ? `heading ${was}` : was).toLowerCase());
        return to ? `${ref[1]}"${to}"${s.slice(ref[0].length)}` : s;
      }
      if (!/^\s*TOC\b/i.test(s)) return s;
      return s.replace(/(\\t\s+")([^"]*)"/gi, (_, head, list: string) => `${head}${list.replace(/[^,;]+/g, (n) => renamed.get(n.trim().toLowerCase()) ?? n)}"`);
    };
    this.each((t) => {
      if (t.name === "w:instrText") t.kids = t.kids.map((n) => (isTag(n) ? n : escapeXml(swap(words(n)))));
      if (t.name === "w:fldSimple") setAttr(t, "w:instr", swap(attr(t, "w:instr") ?? ""));
    });
  }

  /** Goes through the text itself: the body, headers, notes and comments. */
  private text(f: (t: Tag) => void) {
    for (const p of this.b.f.word) if (!/^w:(styles|numbering|settings|fonts|webSettings|glossaryDocument)$/.test(root(p.nodes)!.name)) each(p.nodes, f);
  }

  /**
   * A table's style is stronger than the general look of a file, but weaker than a paragraph's own style.
   * Before the general look moves into the paragraph styles, what the table says goes to its paragraphs.
   */
  private tables(news: Tag[], base: Tag) {
    const byId = new Map(news.map((s) => [attr(s, "w:styleId") ?? "", s]));
    const chain = (s: Tag | undefined) => {
      const out: Tag[] = [];
      for (; s && out.length < 20 && !out.includes(s); s = byId.get(attr(child(s, "w:basedOn") ?? s, "w:val") ?? "")) out.push(s);
      return out;
    };
    const styleOf = (pr: Tag | undefined, n: string) => byId.get(attr(child(pr, n) ?? { name: "", open: "", close: "", kids: [] }, "w:val") ?? "");
    const walk = (t: Tag, look: Tag[]) => {
      for (const k of tags(t)) {
        if (k.name === "w:tbl") walk(k, chain(styleOf(child(k, "w:tblPr"), "w:tblStyle") ?? news.find((s) => attr(s, "w:type") === "table" && attr(s, "w:default") === "1")));
        else if (k.name === "w:p" && look.length) {
          const pr = need(k, "w:pPr", true);
          const mine = chain(styleOf(pr, "w:pStyle") ?? base);
          const give = (to: Tag, which: "w:pPr" | "w:rPr", only: RegExp) => {
            for (const s of look)
              for (const q of tags(child(s, which))) if (only.test(q.name) && !child(to, q.name) && !mine.some((m) => child(child(m, which), q.name))) push(to, copy(q));
          };
          give(pr, "w:pPr", /^w:(spacing|jc|ind)$/);
          inOrder(pr, PPR);
          if (look.some((s) => tags(child(s, "w:rPr")).some((q) => /^w:(rFonts|sz|szCs)$/.test(q.name))))
            each(k.kids, (r) => {
              if (r.name !== "w:r") return;
              const rp = need(r, "w:rPr", true);
              give(rp, "w:rPr", /^w:(rFonts|sz|szCs)$/);
              inOrder(rp, RPR);
            });
          walk(k, look);
        } else walk(k, look);
      }
    };
    for (const p of this.b.f.word) if (/^w:(document|hdr|ftr|footnotes|endnotes)$/.test(root(p.nodes)!.name)) walk(root(p.nodes)!, []);
  }

  /** Writes the general look of a file into a style, and sets back what the first file's general look would add. */
  private fold(style: Tag, which: "r" | "p", mine: Tag | undefined, theirs: Tag | undefined) {
    if (!mine?.kids.length && !theirs?.kids.length) return;
    const pr = need(style, `w:${which}Pr`);
    const names = new Set([...tags(mine), ...tags(theirs)].map((t) => t.name));
    for (const n of names) {
      if (/^w:(lang|rPrChange|pPrChange)$/.test(n) || n.startsWith("w14:")) continue;
      const plain: Record<string, string> = {
        "w:rFonts": '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/>',
        "w:sz": '<w:sz w:val="20"/>',
        "w:szCs": '<w:szCs w:val="20"/>',
        "w:kern": '<w:kern w:val="0"/>',
        "w:color": '<w:color w:val="auto"/>',
        "w:jc": '<w:jc w:val="left"/>',
        "w:ind": '<w:ind w:left="0" w:right="0" w:firstLine="0"/>',
        "w:spacing": which === "p" ? '<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>' : '<w:spacing w:val="0"/>',
      };
      const list = [child(mine, n), theirs && child(theirs, n) ? make(plain[n] ?? `<${n} w:val="0"/>`) : undefined].filter((t): t is Tag => !!t);
      const had = child(pr, n);
      if (!had && list.length) push(pr, copy(list.shift()!));
      const to = child(pr, n);
      // These say several things at once, so only what isn't said yet is added.
      if (to && /^w:(rFonts|spacing|ind)$/.test(n))
        for (const t of list)
          for (const m of t.open.matchAll(/\s(w:\w+)="([^"]*)"/g)) {
            const twin = { "w:ascii": "w:asciiTheme", "w:hAnsi": "w:hAnsiTheme", "w:eastAsia": "w:eastAsiaTheme", "w:cs": "w:cstheme", "w:asciiTheme": "w:ascii", "w:hAnsiTheme": "w:hAnsi", "w:eastAsiaTheme": "w:eastAsia", "w:cstheme": "w:cs", "w:firstLine": "w:hanging", "w:hanging": "w:firstLine" }[m[1]];
            if (attr(to, m[1]) === undefined && (!twin || attr(to, twin) === undefined)) setAttr(to, m[1], m[2]);
          }
    }
    inOrder(pr, which === "r" ? RPR : PPR);
    inOrder(style, "name aliases basedOn next link autoRedefine hidden uiPriority semiHidden unhideWhenUsed qFormat locked personal personalCompose personalReply rsid pPr rPr tblPr trPr tcPr tblStylePr".split(" "));
  }

  private lists() {
    const { a, b } = this;
    const from = b.part("numbering");
    const used = from || /<w:numId /.test(writeRaw(b.body.kids));
    if (!used) return;
    const { path, top } = a.must("numbering", '<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"></w:numbering>');
    const shift = (name: string, at: string) => most(tags(top, name).map((t) => num(t, at) || 0)) + 1;
    const [lists, uses, pics] = [shift("w:abstractNum", "w:abstractNumId"), shift("w:num", "w:numId"), shift("w:numPicBullet", "w:numPicBulletId")];
    const move = (t: Tag, at: string, by: number) => Number.isFinite(num(t, at)) && setAttr(t, at, String(num(t, at) + by));
    this.each((t) => {
      if (t.name === "w:abstractNum") {
        move(t, "w:abstractNumId", lists);
        // Word takes two lists with one of these for the same list, and goes on counting.
        t.kids = t.kids.filter((k) => !isTag(k) || k.name !== "w:nsid");
      } else if (t.name === "w:abstractNumId") move(t, "w:val", lists);
      else if (t.name === "w:num") move(t, "w:numId", uses);
      else if (t.name === "w:numId" && num(t, "w:val") > 0) move(t, "w:val", uses);
      else if (t.name === "w:numPicBullet") move(t, "w:numPicBulletId", pics);
      else if (t.name === "w:lvlPicBulletId") move(t, "w:val", pics);
    });
    if (!from) return;
    this.names(top, from);
    this.bring(b.one("numbering")!, path, [from]);
    const all = [...tags(top), ...tags(from)];
    const of = (n: string) => all.filter((t) => t.name === n);
    top.kids = [...of("w:numPicBullet"), ...of("w:abstractNum"), ...of("w:num"), ...of("w:numIdMacAtCleanup").slice(0, 1)];
  }

  private notes(kind: "footnote" | "endnote" | "comment") {
    const { a, b } = this;
    const from = b.part(`${kind}s`);
    if (!from) return;
    const real = tags(from, `w:${kind}`).filter((t) => kind === "comment" || !attr(t, "w:type") || attr(t, "w:type") === "normal");
    if (!real.length) return;
    const had = !!a.one(`${kind}s`);
    const { path, top } = a.must(`${kind}s`, `${from.open.replace(/\s*\/>$/, ">")}</w:${kind}s>`);
    // The short lines above the notes.
    if (!had && kind !== "comment") push(top, ...tags(from).filter((t) => !real.includes(t)));
    let next = most(tags(top, `w:${kind}`).map((t) => num(t, "w:id") || 0)) + 1;
    const ids = new Map<string, string>();
    for (const t of real) {
      ids.set(attr(t, "w:id") ?? "", String(next));
      setAttr(t, "w:id", String(next++));
    }
    const refs = kind === "comment" ? /^w:comment(Reference|RangeStart|RangeEnd)$/ : kind === "footnote" ? /^w:footnoteReference$/ : /^w:endnoteReference$/;
    this.each((t) => {
      const to = refs.test(t.name) && ids.get(attr(t, "w:id") ?? "");
      if (to) setAttr(t, "w:id", to);
    });
    this.names(top, from);
    this.bring(b.one(`${kind}s`)!, path, real);
    push(top, ...real);
  }

  /** Places that links and page references jump to. */
  private marks() {
    const used = new Set<string>();
    let next = 0;
    for (const p of this.a.f.word)
      each(p.nodes, (t) => {
        if (!/^w:bookmark(Start|End)$/.test(t.name)) return;
        next = Math.max(next, num(t, "w:id") || 0);
        if (t.name === "w:bookmarkStart") used.add((attr(t, "w:name") ?? "").toLowerCase());
      });
    const names = new Map<string, string>();
    const mine = new Set<string>();
    this.each((t) => void (t.name === "w:bookmarkStart" && mine.add((attr(t, "w:name") ?? "").toLowerCase())));
    this.each((t) => {
      if (!/^w:bookmark(Start|End)$/.test(t.name)) return;
      setAttr(t, "w:id", String((num(t, "w:id") || 0) + next + 1));
      const n = attr(t, "w:name");
      if (t.name === "w:bookmarkStart" && n && used.has(n.toLowerCase())) {
        let to = "";
        for (let q = this.k; !to || used.has(to.toLowerCase()) || mine.has(to.toLowerCase()); q++) to = `${n.replace(/_m\d+$/, "").slice(0, 34)}_m${q}`;
        used.add(to.toLowerCase());
        names.set(n, to);
        setAttr(t, "w:name", to);
      }
    });
    if (!names.size) return;
    const swap = (s: string) => s.replace(/[\p{L}\p{N}_]+/gu, (w) => names.get(w) ?? w);
    this.each((t) => {
      const to = t.name === "w:hyperlink" && names.get(attr(t, "w:anchor") ?? "");
      if (to) setAttr(t, "w:anchor", to);
      if (t.name === "w:instrText") t.kids = t.kids.map((k) => (isTag(k) ? k : swap(k)));
      if (t.name === "w:fldSimple") setAttr(t, "w:instr", swap(attr(t, "w:instr") ?? ""));
    });
  }

  private sections() {
    const { a, b } = this;
    if (!child(b.body, "w:sectPr")) push(b.body, make("<w:sectPr></w:sectPr>"));
    const [olds, news] = [a.sections(), b.sections()];
    const EDGE = /^w:(header|footer)Reference$/;
    const say = (t: Tag) => `${t.name} ${attr(t, "w:type") ?? "default"}`;
    // One file can have other headers on even pages, and the other not.
    const flag = (s: Side) => on(child(s.part("settings"), "w:evenAndOddHeaders"));
    if (flag(a) !== flag(b)) {
      for (const s of flag(a) ? news : olds) {
        s.kids = s.kids.filter((k) => !isTag(k) || !EDGE.test(k.name) || attr(k, "w:type") !== "even");
        for (const t of tags(s).filter((q) => EDGE.test(q.name) && (attr(q, "w:type") ?? "default") === "default")) {
          const even = copy(t);
          setAttr(even, "w:type", "even");
          s.kids.unshift(even);
        }
      }
      const set = a.must("settings", '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"></w:settings>').top;
      if (!flag(a)) {
        set.kids = set.kids.filter((k) => !isTag(k) || k.name !== "w:evenAndOddHeaders");
        // Its place is before these.
        const at = set.kids.findIndex((k) => isTag(k) && AFTER.has(k.name.slice(2)));
        set.kids.splice(at < 0 ? set.kids.length : at, 0, make("<w:evenAndOddHeaders/>"));
      }
    }
    // A section without a header shows the one before it. The new file never had that header, so it gets an empty one.
    const shows = new Set(olds.flatMap((s) => tags(s).filter((t) => EDGE.test(t.name)).map(say)));
    const first = openUp(news[0]);
    const has = new Set(tags(first).filter((t) => EDGE.test(t.name)).map(say));
    for (const s of shows) {
      if (has.has(s)) continue;
      const [name, type] = s.split(" ");
      first.kids.unshift(make(`<${name} w:type="${type}" r:id="empty-${name === "w:headerReference" ? "header" : "footer"}"/>`));
    }
    first.kids = first.kids.filter((k) => !isTag(k) || k.name !== "w:type");
    const kind = make(`<w:type w:val="${this.o.start === "page" ? "nextPage" : "continuous"}"/>`);
    const spot = first.kids.findIndex((k) => isTag(k) && !EDGE.test(k.name) && !/^w:(footnotePr|endnotePr)$/.test(k.name));
    first.kids.splice(spot < 0 ? first.kids.length : spot, 0, kind);

    // The last section of the first file ends at its last paragraph.
    const end = child(a.body, "w:sectPr")!;
    const last = tags(a.body).filter((t) => t !== end && !/^w:bookmark|^w:proofErr$/.test(t.name)).at(-1);
    if (last?.name === "w:p" && !child(child(last, "w:pPr"), "w:sectPr")) {
      const pr = need(last, "w:pPr", true);
      push(pr, copy(end));
      const change = child(pr, "w:pPrChange");
      if (change) pr.kids = [...pr.kids.filter((k) => k !== change), change];
    } else {
      const p = make('<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>');
      push(child(p, "w:pPr")!, copy(end));
      a.body.kids.splice(a.body.kids.indexOf(end), 0, p);
    }
  }

  /** Copies what these tags point to, and points them to the copies. */
  private bring(from: string, to: string, nodes: Node[]) {
    const { a, b } = this;
    const ids = new Map<string, string>();
    const asked = new Set<string>();
    each(nodes, (t) => {
      for (const m of t.open.matchAll(/\s(?:r:\w+|o:relid)\s*=\s*["']([^"']+)/g)) asked.add(m[1]);
    });
    for (const l of b.f.links()) {
      const id = attr(l.link, "Id") ?? "";
      if (l.from !== from || SINGLE.test(l.type) || !asked.has(id)) continue;
      if (!l.to) ids.set(id, a.f.link(to, l.type, attr(l.link, "Target") ?? "", true));
      else if (b.f.bytes.has(l.to)) ids.set(id, a.f.link(to, l.type, this.part(l.to)));
    }
    const empty = (kind: string) => {
      const tag = kind === "header" ? "hdr" : "ftr";
      const path = a.f.free(`word/${kind}.xml`);
      a.f.put(path, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:${tag} xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p></w:${tag}>`, `${TYPE}${kind}+xml`);
      return a.f.link(to, `${REL}/${kind}`, path);
    };
    each(nodes, (t) => {
      if (!/\s(?:r:\w+|o:relid)\s*=/.test(t.open)) return;
      t.open = t.open.replace(/(\s(?:r:\w+|o:relid)\s*=\s*["'])([^"']+)/g, (all, head, id) => {
        const none = /^empty-(header|footer)$/.exec(id);
        if (none) ids.set(id, ids.get(id) ?? empty(none[1]));
        return ids.has(id) ? head + ids.get(id) : all;
      });
    });
  }

  /** Copies a part of the new file, with all that it points to. */
  private part(path: string): string {
    const had = this.made.get(path);
    if (had) return had;
    const { a, b } = this;
    const to = a.f.free(path);
    this.made.set(path, to);
    const p = b.f.parts.get(path);
    a.f.put(to, p ? writeRaw(p.nodes) : b.f.bytes.get(path)!, b.f.typeOf(path));
    for (const l of b.f.links()) {
      if (l.from !== path || SINGLE.test(l.type)) continue;
      const id = attr(l.link, "Id");
      if (!l.to) a.f.link(to, l.type, attr(l.link, "Target") ?? "", true, id);
      else if (b.f.bytes.has(l.to)) a.f.link(to, l.type, this.part(l.to), false, id);
    }
    return to;
  }

  /** The kinds of tags that a part uses are named on its first tag. */
  private names(to: Tag, from: Tag) {
    const spaces = (t: Tag) => new Map([...t.open.matchAll(/\sxmlns:([\w.-]+)\s*=\s*["']([^"']*)["']/g)].map((m) => [m[1], m[2]]));
    const [x, y] = [spaces(to), spaces(from)];
    for (const [k, v] of y) {
      if (!x.has(k)) setAttr(to, `xmlns:${k}`, v);
      else if (x.get(k) !== v) throw new WordError("it’s saved in a way that can’t be joined. Open it in Word, save it as a normal .docx and try again");
    }
    // Older files call this ve:Ignorable. With both names on one tag, Word can't open the file.
    const say = (all: Map<string, string>) => `${[...all].find((n) => n[1] === "http://schemas.openxmlformats.org/markup-compatibility/2006")?.[0] ?? "mc"}:Ignorable`;
    const skip = attr(from, say(y));
    const mine = say(spaces(to));
    if (skip) setAttr(to, mine, [...new Set(`${attr(to, mine) ?? ""} ${skip}`.split(/\s+/).filter(Boolean))].join(" "));
  }
}

/** What comes after w:evenAndOddHeaders in the settings. */
const AFTER = new Set(
  "bookFoldRevPrinting bookFoldPrinting bookFoldPrintingSheets drawingGridHorizontalSpacing drawingGridVerticalSpacing displayHorizontalDrawingGridEvery displayVerticalDrawingGridEvery doNotUseMarginsForDrawingGridOrigin drawingGridHorizontalOrigin drawingGridVerticalOrigin doNotShadeFormData noPunctuationKerning characterSpacingControl printTwoOnOne strictFirstAndLastChars noLineBreaksAfter noLineBreaksBefore savePreviewPicture doNotValidateAgainstSchema saveInvalidXml ignoreMixedContent alwaysShowPlaceholderText doNotDemarcateInvalidXml saveXmlDataOnly useXSLTWhenSaving saveThroughXslt showXMLTags alwaysMergeEmptyNamespace updateFields hdrShapeDefaults footnotePr endnotePr compat docVars rsids mathPr attachedSchema themeFontLang clrSchemeMapping doNotIncludeSubdocsInStats doNotAutoCompressPictures forceUpgrade captions readModeInkLockDown smartTagType schemaLibrary shapeDefaults doNotEmbedSmartTags decimalSymbol listSeparator".split(" "),
);
