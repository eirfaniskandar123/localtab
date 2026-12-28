/**
 * XML that comes back exactly as it was, apart from what's changed on purpose.
 * Every tag keeps its own spelling, so a file that nobody touches is written letter for letter.
 */
export interface Tag {
  /** With its prefix, such as w:p. */
  name: string;
  /** The whole opening tag as it stands in the file. */
  open: string;
  /** The closing tag, or nothing when the opening tag closes itself. */
  close: string;
  kids: Node[];
}
/** Text, comments and instructions stay plain strings. */
export type Node = Tag | string;

const PIECE = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<![^>]*>|<\/([^\s>]+)\s*>|<([^\s/>]+)(?:"[^"]*"|'[^']*'|[^'">])*>/g;

export function parseRaw(xml: string): Node[] {
  const top: Node[] = [];
  const open: { tag: Tag; kids: Node[] }[] = [];
  let into = top;
  let at = 0;
  for (const m of xml.matchAll(PIECE)) {
    if (m.index > at) into.push(xml.slice(at, m.index));
    at = m.index + m[0].length;
    if (m[2]) {
      const tag: Tag = { name: m[2], open: m[0], close: "", kids: [] };
      into.push(tag);
      if (!m[0].endsWith("/>")) {
        open.push({ tag, kids: into });
        into = tag.kids;
      }
    } else if (m[1]) {
      const last = open.pop();
      if (last?.tag.name !== m[1]) throw new Error(`Tags don’t match: ${m[1]}`);
      last.tag.close = m[0];
      into = last.kids;
    } else into.push(m[0]);
  }
  if (open.length) throw new Error("A tag isn’t closed");
  if (at < xml.length) into.push(xml.slice(at));
  return top;
}

export function writeRaw(nodes: Node[]): string {
  const out: string[] = [];
  const walk = (list: Node[]) => {
    for (const n of list) {
      if (typeof n === "string") out.push(n);
      else {
        out.push(n.open);
        walk(n.kids);
        out.push(n.close);
      }
    }
  };
  walk(nodes);
  return out.join("");
}

export const isTag = (n: Node | undefined): n is Tag => typeof n === "object";
export const tags = (t: Tag | undefined, name?: string) => (t?.kids ?? []).filter((k): k is Tag => isTag(k) && (!name || k.name === name));
export const child = (t: Tag | undefined, name: string) => tags(t, name)[0] as Tag | undefined;
export const root = (nodes: Node[]) => nodes.find(isTag);

const unescape = (s: string) => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => (hex || dec ? String.fromCodePoint(parseInt(hex ?? dec, hex ? 16 : 10)) : (({ lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" }) as Record<string, string>)[name] ?? all));
export const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const spot = (name: string) => new RegExp(`\\s${name.replace(/[.:]/g, "\\$&")}\\s*=\\s*("[^"]*"|'[^']*')`);
export function attr(t: Tag, name: string): string | undefined {
  const m = spot(name).exec(t.open);
  return m ? unescape(m[1].slice(1, -1)) : undefined;
}
export function setAttr(t: Tag, name: string, value: string) {
  const put = ` ${name}="${escapeXml(value)}"`;
  t.open = spot(name).test(t.open) ? t.open.replace(spot(name), () => put) : t.open.replace(/\s*\/?>$/, (end) => put + end.trim());
}
export function dropAttr(t: Tag, name: string) {
  t.open = t.open.replace(spot(name), "");
}

/** All the words under a tag. */
export function words(t: Node): string {
  if (typeof t === "string") return t.startsWith("<") ? "" : unescape(t);
  return t.kids.map(words).join("");
}

/** Goes through every tag, the outer ones first. */
export function each(nodes: Node[], f: (t: Tag) => void) {
  for (const n of nodes)
    if (isTag(n)) {
      f(n);
      each(n.kids, f);
    }
}
