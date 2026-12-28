/** A Word file as plain text, Markdown or clean HTML. */
import type { Block, Cell, Doc, Inline, Para, Section, Table } from "./model";

export type TextFormat = "plain" | "md" | "html";
export interface WordTextOptions {
  format: TextFormat;
  /** Add the headers and footers, once each. */
  edges: boolean;
  /** Add footnotes and endnotes at the end. */
  notes: boolean;
}

/** A stretch of text that looks the same. */
interface Bit {
  text: string;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  vert?: "super" | "sub";
  link?: string;
  /** Number of a note. */
  note?: string;
}

const same = (a: Bit, b: Bit) => !a.note && !b.note && !!a.bold === !!b.bold && !!a.italic === !!b.italic && !!a.strike === !!b.strike && a.vert === b.vert && a.link === b.link;
const outside = (l?: string) => (l && /^(https?|mailto|tel|ftp):/i.test(l) ? l : undefined);

const htmlSafe = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s: string) => htmlSafe(s).replace(/"/g, "&quot;");
const mdSafe = (s: string) => s.replace(/[\\`*[\]]/g, "\\$&").replace(/(^|[^\p{L}\p{N}])_|_(?=$|[^\p{L}\p{N}])/gu, (m) => m.replace("_", "\\_")).replace(/<(?=[a-z/!])/gi, "\\<");
/** A line of text that would turn into a heading, a quote or a list. */
const mdStart = (s: string) => s.replace(/^(\s*)(#{1,6}\s|>|[-+]\s|={3,}|-{3,})/, "$1\\$2").replace(/^(\s*\d+)([.)]\s)/, "$1\\$2");

export function wordToText(doc: Doc, o: WordTextOptions): string {
  return new Writer(doc, o).all();
}

class Writer {
  private used: { mark: string; blocks: Block[] }[] = [];
  constructor(private doc: Doc, private o: WordTextOptions) {}

  all(): string {
    const { doc, o } = this;
    const parts: string[] = [];
    const sections: Section[] = [...doc.body.flatMap((b) => (b.t === "p" && b.section ? [b.section] : [])), doc.last];
    const edge = (which: "header" | "footer") => {
      const seen = new Set<string>();
      for (const s of sections)
        for (const b of [s[which].first, s[which].default, s[which].even]) {
          const t = b && this.blocks(b);
          if (t?.trim()) seen.add(t);
        }
      parts.push(...seen);
    };
    if (o.edges) edge("header");
    parts.push(this.blocks(doc.body));
    if (o.notes && this.used.length) parts.push(this.notes());
    if (o.edges) edge("footer");
    const out = parts.filter((p) => p.trim()).join(o.format === "html" ? "\n" : "\n\n");
    return out.replace(/\n{3,}/g, "\n\n").trim();
  }

  private notes(): string {
    const { format } = this.o;
    // A note can hold a note of its own, so the list may grow.
    const rows: string[] = [];
    for (let i = 0; i < this.used.length && i < 5000; i++) {
      const { mark, blocks } = this.used[i];
      const t = this.flat(blocks).replace(new RegExp(`^(<sup>)?${mark.replace(/^e/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(</sup>)?\\s*`), "");
      rows.push(format === "md" ? `[^${mark}]: ${t}` : format === "html" ? `<li id="note-${attr(mark)}" value="${i + 1}">${t}</li>` : `[${mark}] ${t}`);
    }
    return format === "html" ? `<ol class="notes">\n${rows.join("\n")}\n</ol>` : rows.join("\n");
  }

  /** Blocks on one line, for a cell or a note. */
  private flat(blocks: Block[]): string {
    const html = this.o.format === "html";
    const out: string[] = [];
    const walk = (bs: Block[]) => {
      for (const b of bs) {
        if (b.t === "table") b.rows.forEach((r) => r.cells.forEach((c) => walk(c.blocks)));
        else {
          const t = `${b.label ? `${b.label.bullet ? "•" : this.safe(b.label.text.trim())} ` : ""}${this.inline(this.bits(b.items)).trim()}`.trim();
          if (t) out.push(t);
          walk(boxes(b));
        }
      }
    };
    walk(blocks);
    return html ? out.join("<br>") : out.join(this.o.format === "md" ? "<br>" : " / ").replace(/ *\n/g, this.o.format === "md" ? "<br>" : " ");
  }

  private safe(s: string) {
    return this.o.format === "html" ? htmlSafe(s) : this.o.format === "md" ? mdSafe(s) : s;
  }

  private bits(items: Inline[], plainLook = false): Bit[] {
    const out: Bit[] = [];
    const push = (b: Bit) => {
      const last = out.at(-1);
      if (last && same(last, b)) last.text += b.text;
      else out.push(b);
    };
    for (const i of items) {
      if (i.t === "drawing" || i.props.hidden) continue;
      if (i.t === "text") {
        const text = (i.props.caps ? i.text.toUpperCase() : i.text).replace(/[\u00ad\u2060\ufeff]/g, "");
        if (text) push({ text, bold: !plainLook && i.props.bold, italic: !plainLook && i.props.italic, strike: !!i.props.strike, vert: i.props.vert, link: outside(i.link) });
      } else if (i.t === "tab") push({ text: "\t" });
      else if (i.t === "break") push({ text: i.kind === "line" ? "\n" : "" });
      else if (i.t === "note") {
        const blocks = (i.kind === "foot" ? this.doc.footnotes : this.doc.endnotes).get(i.id);
        const mark = i.kind === "end" && this.doc.footnotes.size > 0 ? `e${i.label}` : i.label;
        if (!this.o.notes || !mark || !blocks) continue;
        this.used.push({ mark, blocks });
        out.push({ text: mark, note: mark });
      }
    }
    return out;
  }

  private inline(bits: Bit[]): string {
    const { format } = this.o;
    let out = "";
    for (const b of bits) {
      if (b.note) {
        out += format === "md" ? `[^${b.note}]` : format === "html" ? `<sup><a href="#note-${attr(b.note)}">${htmlSafe(b.note)}</a></sup>` : `[${b.note}]`;
        continue;
      }
      if (format === "plain") {
        out += b.text;
        continue;
      }
      // The signs go round the words, not round the spaces beside them.
      const [, before, mid, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(b.text)!;
      let t = mid;
      if (t) {
        if (format === "html") {
          t = htmlSafe(t).replace(/\n/g, "<br>\n");
          if (b.vert) t = `<${b.vert === "super" ? "sup" : "sub"}>${t}</${b.vert === "super" ? "sup" : "sub"}>`;
          if (b.strike) t = `<s>${t}</s>`;
          if (b.italic) t = `<em>${t}</em>`;
          if (b.bold) t = `<strong>${t}</strong>`;
          if (b.link) t = `<a href="${attr(b.link)}">${t}</a>`;
        } else {
          t = mdSafe(t).replace(/\n/g, "  \n");
          if (b.vert) t = `<${b.vert === "super" ? "sup" : "sub"}>${t}</${b.vert === "super" ? "sup" : "sub"}>`;
          if (b.strike) t = `~~${t}~~`;
          if (b.italic) t = `*${t}*`;
          if (b.bold) t = `**${t}**`;
          if (b.link) t = `[${t}](${/[\s()]/.test(b.link) ? `<${b.link}>` : b.link})`;
        }
      }
      const gap = (s: string) => (format === "html" ? s.replace(/\n/g, "<br>\n").replace(/\t/g, " ") : format === "md" ? s.replace(/\n/g, "  \n").replace(/\t/g, " ") : s);
      out += gap(before) + (format === "md" || format === "html" ? t.replace(/\t+/g, " ") : t) + gap(after);
    }
    return out;
  }

  blocks(blocks: Block[]): string {
    const { format } = this.o;
    const out: string[] = [];
    // The lists that are open: their kind and how far their text stands in.
    const open: { tag: string; level: number; width: number; last: number; sign: string }[] = [];
    let lastList = false;
    const close = (to = 0) => {
      while (open.length > to) {
        const l = open.pop()!;
        if (format === "html") out.push(`</li></${l.tag}>`);
      }
    };
    const add = (s: string, tight = false) => {
      if (!s.trim()) return;
      if (tight && out.length && format !== "html") out[out.length - 1] += `\n${s}`;
      else out.push(s);
    };
    for (const b of blocks) {
      if (b.t === "table") {
        close();
        lastList = false;
        add(b.frame ? this.blocks(b.rows.flatMap((r) => r.cells.flatMap((c) => c.blocks))) : this.table(b));
        continue;
      }
      const level = b.props.outline && b.props.outline <= 6 ? b.props.outline : 0;
      const text = this.inline(this.bits(b.items, !!level)).replace(/^\n+|\s+$/g, "");
      const label = b.label && text.trim() ? b.label : undefined;
      const inner = boxes(b);
      if (level && text.trim()) {
        close();
        lastList = false;
        const full = `${label && !label.bullet ? `${this.safe(label.text.trim())} ` : ""}${text.trim()}`;
        add(format === "html" ? `<h${level}>${full}</h${level}>` : format === "md" ? `${"#".repeat(level)} ${full.replace(/\s*\n\s*/g, " ")}` : full);
      } else if (label) {
        const at = b.props.num?.level ?? 0;
        const mark = label.text.trim();
        // Lists that Markdown and HTML can number themselves. "1.1" and "(a)" are written out.
        const number = /^(\d+)[.)]$/.exec(mark);
        if (label.bullet || number) {
          while (open.length && open.at(-1)!.level > at) close(open.length - 1);
          const tag = label.bullet ? "ul" : "ol";
          if (open.at(-1)?.level === at && open.at(-1)!.tag !== tag) close(open.length - 1);
          const count = number ? Number(number[1]) : 0;
          // A list that starts again is a new list, or its numbers would go on.
          const again = open.at(-1)?.level === at && !!number && count <= open.at(-1)!.last;
          const dot = again && open.at(-1)!.sign === "." ? ")" : again ? "." : (open.at(-1)?.level === at && open.at(-1)!.sign) || ".";
          if (again) close(open.length - 1);
          const mine = open.at(-1)?.level === at;
          const sign = label.bullet ? "- " : `${count}${dot} `;
          if (format === "html") {
            if (mine) out.push("</li>");
            else {
              open.push({ tag, level: at, width: 0, last: count, sign: dot });
              out.push(tag === "ol" && count !== 1 ? `<ol start="${count}">` : `<${tag}>`);
            }
            open.at(-1)!.last = count;
            out.push(`<li>${text.trim()}`);
          } else {
            if (!mine) open.push({ tag, level: at, width: sign.length, last: count, sign: dot });
            else Object.assign(open.at(-1)!, { width: sign.length, last: count });
            const pad = format === "md" ? open.slice(0, -1).reduce((a, l) => a + l.width, 0) : at * 2;
            add(`${" ".repeat(pad)}${format === "md" ? sign : label.bullet ? "• " : `${mark} `}${text.trim().replace(/\n/g, `\n${" ".repeat(pad + sign.length)}`)}`, lastList);
          }
        } else {
          close();
          const full = `${this.safe(mark)} ${text.trim()}`;
          add(format === "html" ? `<p>${full}</p>` : format === "md" ? mdStart(full) : `${" ".repeat(at * 2)}${full}`, lastList && format === "plain");
        }
        lastList = true;
      } else if (text.trim()) {
        close();
        lastList = false;
        add(format === "html" ? `<p>${text.trim()}</p>` : format === "md" ? mdStart(text.trim()) : text);
      }
      if (inner.length) {
        close();
        lastList = false;
        add(this.blocks(inner));
      }
    }
    close();
    return out.join(format === "html" ? "\n" : "\n\n");
  }

  private table(t: Table): string {
    const { format } = this.o;
    const rows = t.rows.filter((r) => r.cells.length);
    if (!rows.length) return "";
    if (format === "html") {
      const cell = (c: Cell, tag: string) => (c.rows === 0 ? "" : `<${tag}${c.span > 1 ? ` colspan="${c.span}"` : ""}${c.rows > 1 ? ` rowspan="${c.rows}"` : ""}>${this.flat(c.blocks)}</${tag}>`);
      return `<table>\n${rows.map((r) => `<tr>${r.cells.map((c) => cell(c, r.header ? "th" : "td")).join("")}</tr>`).join("\n")}\n</table>`;
    }
    const grid = rows.map((r) => [...Array<string>(r.skip).fill(""), ...r.cells.flatMap((c) => [this.flat(c.blocks), ...Array<string>(Math.max(0, c.span - 1)).fill("")])]);
    if (format === "plain") return grid.map((r) => r.map((c) => c.replace(/\t/g, " ")).join("\t").trimEnd()).join("\n");
    const n = Math.max(...grid.map((r) => r.length));
    const line = (r: string[]) => `| ${Array.from({ length: n }, (_, i) => (r[i] ?? "").replace(/\|/g, "\\|").trim()).join(" | ")} |`;
    return [line(grid[0]), `|${" --- |".repeat(n)}`, ...grid.slice(1).map(line)].join("\n");
  }
}

/** Text in the boxes and shapes that belong to a paragraph. */
export function boxes(p: Para): Block[] {
  return p.items.flatMap((i) => (i.t === "drawing" ? i.parts.flatMap((x) => [x, ...(x.parts ?? [])]).flatMap((x) => x.shape?.text?.blocks ?? []) : []));
}

/** How many pictures the file has, and how many tables. */
export function countParts(doc: Doc): { tables: number; pictures: number } {
  let tables = 0;
  let pictures = 0;
  const walk = (blocks: Block[]) => {
    for (const b of blocks) {
      if (b.t === "table") {
        if (!b.frame) tables++;
        b.rows.forEach((r) => r.cells.forEach((c) => walk(c.blocks)));
      } else {
        pictures += b.items.reduce((a, i) => a + (i.t === "drawing" ? i.parts.filter((x) => x.picture || x.parts).length : 0), 0);
        walk(boxes(b));
      }
    }
  };
  walk(doc.body);
  return { tables, pictures };
}
