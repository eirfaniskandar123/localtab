/** What changed between two Word files, paragraph by paragraph and word by word. */
import { diffTokens, diffWords, type Part } from "@/lib/text/diff";
import type { Block, Doc, Inline, Para, Section } from "./model";
import { boxes } from "./text";

export type Place = "text" | "table" | "header" | "footer" | "note";
export interface Line {
  text: string;
  place: Place;
  /** 1 to 9 for a heading. */
  level?: number;
  /** A line of a table of contents. The page number at its end isn't part of the text. */
  toc?: boolean;
}
export type Change = "same" | "changed" | "new" | "gone" | "from" | "to";
export interface CompareRow {
  /** "from" and "to" are the two ends of a paragraph that moved. */
  t: Change;
  a?: Line;
  b?: Line;
  /** For a changed paragraph: the old words, the new words, and both in one. */
  words?: { left: Part[]; right: Part[]; merged: Part[] };
}
export interface CompareOptions {
  caps: boolean;
  /** Headers, footers and notes too. */
  edges: boolean;
}

/** The words of a paragraph as you read them. Its number is left out: one new item would change all the others. */
function textOf(items: Inline[]): string {
  let s = "";
  for (const i of items) {
    if (i.props.hidden) continue;
    if (i.t === "text") s += i.text;
    else if (i.t === "tab") s += "\t";
    else if (i.t === "break") s += " ";
  }
  return s.replace(/[\u00ad\u200b\u2060\ufeff]/g, "").replace(/\u00a0/g, " ").trim();
}

const isToc = (p: Para) => /^toc ?\d/i.test(p.props.style ?? "") || p.items.some((i) => "link" in i && i.link?.startsWith("#_Toc"));

export function wordLines(doc: Doc, edges: boolean): Line[] {
  const out: Line[] = [];
  const add = (blocks: Block[], place: Place) => {
    for (const b of blocks) {
      if (b.t === "table") {
        // A row is read as one line, so a changed cell shows with the rest of its row.
        for (const r of b.rows) {
          const text = r.cells.map((c) => cell(c.blocks)).join(" | ");
          if (/[^\s|]/.test(text)) out.push({ text, place: place === "text" ? "table" : place });
        }
        continue;
      }
      const text = textOf(b.items);
      if (text) out.push({ text, place, level: b.props.outline, ...(isToc(b) && { toc: true }) });
      add(boxes(b), place);
    }
  };
  const cell = (blocks: Block[]): string =>
    blocks
      .flatMap((b) => (b.t === "table" ? b.rows.map((r) => r.cells.map((c) => cell(c.blocks)).join(" ")) : [textOf(b.items), cell(boxes(b))]))
      .filter(Boolean)
      .join(" ");
  const sections: Section[] = [...doc.body.flatMap((b) => ((b as Para).section ? [(b as Para).section!] : [])), doc.last];
  const edge = (which: "header" | "footer") => {
    const seen = new Set<string>();
    for (const s of sections)
      for (const part of [s[which].first, s[which].default, s[which].even]) {
        const from = out.length;
        if (part) add(part, which);
        const key = out.slice(from).map((l) => l.text).join("\n");
        if (seen.has(key)) out.length = from;
        seen.add(key);
      }
  };
  if (edges) edge("header");
  add(doc.body, "text");
  if (edges) {
    for (const list of [doc.footnotes, doc.endnotes]) for (const blocks of list.values()) add(blocks, "note");
    edge("footer");
  }
  return out;
}

const bag = (s: string) => {
  const m = new Map<string, number>();
  for (const w of s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []) m.set(w, (m.get(w) ?? 0) + 1);
  return m;
};
/** How much two paragraphs share, 0 to 1. */
function alike(a: Map<string, number>, b: Map<string, number>): number {
  let [both, all] = [0, 0];
  for (const [w, n] of a) {
    both += Math.min(n, b.get(w) ?? 0);
    all += n;
  }
  for (const n of b.values()) all += n;
  return all ? (2 * both) / all : 0;
}
/** Below this, two paragraphs are two different paragraphs. */
const ALIKE = 0.4;
/** Bigger blocks than this aren't searched for pairs, so a long file can't stop the page. */
const MOST = 250_000;

/** Pairs old paragraphs with new ones in one changed stretch, in order, so that the pairs share as much as they can. */
function pair(a: Line[], b: Line[]): [number, number][] {
  const [n, m] = [a.length, b.length];
  if (!n || !m || n * m > MOST) return [];
  const [x, y] = [a.map((l) => bag(l.text)), b.map((l) => bag(l.text))];
  const w = m + 1;
  const best = new Float64Array((n + 1) * w);
  const score = new Float64Array(n * m);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) {
      // One new and one old short line in the same spot is an edit, such as a new date.
      const s = a[i].place !== b[j].place ? 0 : n === 1 && m === 1 && x[0].size < 5 && y[0].size < 5 ? 1 : alike(x[i], y[j]);
      score[i * m + j] = s;
      best[i * w + j] = Math.max(best[(i + 1) * w + j], best[i * w + j + 1], s >= ALIKE ? s + best[(i + 1) * w + j + 1] : 0);
    }
  const out: [number, number][] = [];
  for (let i = 0, j = 0; i < n && j < m; ) {
    const s = score[i * m + j];
    if (s >= ALIKE && best[i * w + j] === s + best[(i + 1) * w + j + 1]) out.push([i++, j++]);
    else if (best[i * w + j] === best[(i + 1) * w + j]) i++;
    else j++;
  }
  return out;
}

export function compareLines(a: Line[], b: Line[], caps: boolean): CompareRow[] {
  const key = (l: Line) => {
    const s = (l.toc ? l.text.replace(/\t+[\divxlc]+$/i, "") : l.text).replace(/\s+/g, " ").replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
    return `${l.place} ${caps ? s : s.toLowerCase()}`;
  };
  const ops = diffTokens(a.map(key), b.map(key));
  const rows: CompareRow[] = [];
  let [i, j] = [0, 0];
  for (let k = 0; k < ops.length; ) {
    if (ops[k].t === "=") {
      rows.push({ t: "same", a: a[i++], b: b[j++] });
      k++;
      continue;
    }
    const [i0, j0] = [i, j];
    for (; k < ops.length && ops[k].t !== "="; k++) if (ops[k].t === "-") i++;
      else j++;
    const [old, now] = [a.slice(i0, i), b.slice(j0, j)];
    let [p, q] = [0, 0];
    for (const [x, y] of [...pair(old, now), [old.length, now.length]]) {
      while (p < x) rows.push({ t: "gone", a: old[p++] });
      while (q < y) rows.push({ t: "new", b: now[q++] });
      if (x < old.length) rows.push({ t: "changed", a: old[p], b: now[q], words: diffWords(old[p++].text, now[q++].text, { ignoreCase: !caps, ignoreSpace: true }) });
    }
  }
  // The same words gone in one place and new in another: they moved.
  const gone = new Map<string, CompareRow[]>();
  for (const r of rows) if (r.t === "gone" && r.a!.text.length >= 20) gone.set(key(r.a!), [...(gone.get(key(r.a!)) ?? []), r]);
  for (const r of rows) {
    const from = r.t === "new" ? gone.get(key(r.b!))?.shift() : undefined;
    if (from) [from.t, r.t] = ["from", "to"];
  }
  return rows;
}

export const compareDocs = (a: Doc, b: Doc, o: CompareOptions) => compareLines(wordLines(a, o.edges), wordLines(b, o.edges), o.caps);

export function countChanges(rows: CompareRow[]) {
  const n = { changed: 0, new: 0, gone: 0, moved: 0 };
  for (const r of rows)
    if (r.t === "to") n.moved++;
    else if (r.t === "changed" || r.t === "new" || r.t === "gone") n[r.t]++;
  return { ...n, all: n.changed + n.new + n.gone + n.moved };
}

/** The changes as plain text, for an email. Each one stands under the heading it belongs to. */
export function changeList(rows: CompareRow[], names: [string, string]): string {
  const out = [`Changes from ${names[0]} to ${names[1]}`];
  let head = "";
  let said = "";
  const mark = (parts: Part[]) => parts.map((p) => (p.t === "-" ? `[-${p.s}-]` : p.t === "+" ? `[+${p.s}+]` : p.s)).join("");
  for (const r of rows) {
    const l = (r.b ?? r.a)!;
    if (l.level && l.place === "text") head = l.text;
    const line = r.t === "changed" ? `Changed: ${mark(r.words!.merged)}` : r.t === "new" ? `New: ${l.text}` : r.t === "gone" ? `Taken out: ${l.text}` : r.t === "to" ? `Moved here: ${l.text}` : "";
    if (!line) continue;
    if (head !== said) {
      out.push("", head);
      said = head;
    } else out.push("");
    out.push(line);
  }
  return out.join("\n");
}
