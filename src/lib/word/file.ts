/** A Word file as its parts, each one written back letter for letter unless something in it changed. */
import { decodeText, openPackage, resolvePath, WordError } from "./package";
import { attr, child, escapeXml, isTag, type Node, parseRaw, root, setAttr, type Tag, tags, writeRaw } from "./raw";

const W = ["http://schemas.openxmlformats.org/wordprocessingml/2006/main", "http://purl.oclc.org/ooxml/wordprocessingml/main"];
/** Which styles hide their text. */
export type Looks = (id: string | undefined) => boolean;

const prefixOf = (nodes: Node[]) => {
  const ns = [...(root(nodes)?.open ?? "").matchAll(/\sxmlns(?::([\w.-]+))?\s*=\s*["']([^"']*)["']/g)].find((m) => W.includes(m[2]));
  return ns ? (ns[1] ? `${ns[1]}:` : "") : "none:";
};

export interface Part {
  path: string;
  was: string;
  nodes: Node[];
  /** The prefix of Word's own tags here, with its colon. */
  w: string;
}

export class WordFile {
  parts = new Map<string, Part>();
  constructor(readonly bytes: Map<string, Uint8Array>, readonly main: string) {
    for (const [path, b] of bytes) {
      if (!/\.(xml|rels)$/i.test(path)) continue;
      const was = decodeText(b).replace(/^\ufeff/, "");
      let nodes: Node[];
      try {
        nodes = parseRaw(was);
      } catch {
        // A part that can't be read stays as it is, unless it's one that matters.
        if (path === main) throw new WordError("part of it is damaged. Open it in Word, save it again and try once more");
        continue;
      }
      this.parts.set(path, { path, was, nodes, w: prefixOf(nodes) });
    }
  }
  /** Word's own parts: the text, headers, notes, styles and settings. */
  get word(): Part[] {
    return [...this.parts.values()].filter((p) => p.w !== "none:");
  }
  top(path: string) {
    const p = this.parts.get(path);
    return p && root(p.nodes);
  }
  looks(): Looks {
    const list = new Map<string, { base?: string; hides?: boolean }>();
    for (const p of this.word) {
      const top = root(p.nodes)!;
      if (top.name === `${p.w}styles`)
        for (const s of tags(top, `${p.w}style`)) {
          const vanish = child(child(s, `${p.w}rPr`), `${p.w}vanish`);
          const base = child(s, `${p.w}basedOn`);
          list.set(attr(s, `${p.w}styleId`) ?? "", { base: base && attr(base, `${p.w}val`), hides: vanish && on(vanish, p.w) });
        }
    }
    return (id) => {
      for (let n = 0, s = id === undefined ? undefined : list.get(id); s && n < 20; n++, s = s.base === undefined ? undefined : list.get(s.base)) if (s.hides !== undefined) return s.hides;
      return false;
    };
  }
  /** Every link between parts: where it's written, and where it goes. */
  links(): { from: string; rels: Tag; link: Tag; to: string; type: string }[] {
    return [...this.parts.values()]
      .filter((p) => p.path.endsWith(".rels"))
      .flatMap((p) => {
        const dir = p.path.replace(/_rels\/[^/]*$/, "");
        const rels = root(p.nodes)!;
        const from = dir + p.path.slice(p.path.lastIndexOf("/") + 1).replace(/\.rels$/, "");
        return tags(rels).map((link) => ({ from, rels, link, type: attr(link, "Type") ?? "", to: attr(link, "TargetMode") === "External" ? "" : resolvePath(dir, attr(link, "Target") ?? "") }));
      });
  }
  unlink(test: (l: { from: string; to: string; type: string }) => boolean) {
    for (const l of this.links()) if (test(l)) l.rels.kids = l.rels.kids.filter((k) => k !== l.link);
  }
  /** Lets go of the parts that nothing points to any more. */
  sweep() {
    const by = new Map<string, string[]>();
    for (const l of this.links()) by.set(l.from, [...(by.get(l.from) ?? []), l.to]);
    const seen = new Set<string>();
    const low = new Map([...this.bytes.keys()].map((k) => [k.toLowerCase(), k]));
    const queue = [""];
    while (queue.length) {
      for (const t of by.get(queue.pop()!) ?? []) {
        const to = low.get(t.toLowerCase());
        if (to && !seen.has(to)) {
          seen.add(to);
          queue.push(to);
        }
      }
    }
    for (const path of [...this.bytes.keys()]) {
      if (path === "[Content_Types].xml" || path === "_rels/.rels") continue;
      const owner = path.endsWith(".rels") ? path.replace(/_rels\/([^/]*)\.rels$/, "$1") : path;
      if (seen.has(owner)) continue;
      this.bytes.delete(path);
      this.parts.delete(path);
    }
    const types = this.top("[Content_Types].xml");
    if (types) types.kids = types.kids.filter((k) => !isTag(k) || !k.name.endsWith("Override") || low.has((attr(k, "PartName") ?? "").slice(1).toLowerCase()) === false || this.bytes.has(low.get((attr(k, "PartName") ?? "").slice(1).toLowerCase())!));
  }
  /** A path that nothing has yet. */
  free(path: string): string {
    const low = new Set([...this.bytes.keys()].map((k) => k.toLowerCase()));
    for (let n = 1, p = path; ; p = path.replace(/(\.[^./]*)?$/, `_${++n}$1`)) if (!low.has(p.toLowerCase())) return p;
  }
  put(path: string, data: string | Uint8Array, type: string) {
    this.bytes.set(path, typeof data === "string" ? new TextEncoder().encode(data) : data);
    if (typeof data === "string") this.parts.set(path, { path, was: data, nodes: parseRaw(data), w: prefixOf(parseRaw(data)) });
    // Most files name the kind of all .rels parts at once, but some name it part by part. Word needs it either way.
    const kind = path.endsWith(".rels") ? "application/vnd.openxmlformats-package.relationships+xml" : type;
    if (kind) this.setType(path, kind);
  }
  /** What kind of part this is. */
  typeOf(path: string): string {
    const all = tags(this.top("[Content_Types].xml"));
    const own = all.find((t) => t.name.endsWith("Override") && attr(t, "PartName")?.toLowerCase() === `/${path}`.toLowerCase());
    const ext = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
    return attr(own ?? all.find((t) => t.name.endsWith("Default") && attr(t, "Extension")?.toLowerCase() === ext) ?? { name: "", open: "", close: "", kids: [] }, "ContentType") ?? "";
  }
  setType(path: string, type: string) {
    if (this.typeOf(path) === type) return;
    const top = this.top("[Content_Types].xml")!;
    const own = tags(top).find((t) => t.name.endsWith("Override") && attr(t, "PartName")?.toLowerCase() === `/${path}`.toLowerCase());
    if (own) setAttr(own, "ContentType", type);
    else top.kids.push(root(parseRaw(`<${top.name.replace(/Types$/, "Override")} PartName="/${escapeXml(path)}" ContentType="${escapeXml(type)}"/>`))!);
  }
  /** Points one part to another, or to a place outside the file. Gives the name of the link. */
  link(from: string, type: string, to: string, outside = false, id?: string): string {
    const path = from.replace(/([^/]*)$/, "_rels/$1.rels");
    if (!this.parts.has(path)) this.put(path, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>', "");
    const top = this.top(path)!;
    if (!top.close) [top.open, top.close] = [top.open.replace(/\s*\/>$/, ">"), `</${top.name}>`];
    const used = new Set(tags(top).map((t) => attr(t, "Id")));
    let name = id ?? `rId${used.size + 1}`;
    for (let n = used.size + 1; used.has(name); n++) name = `rId${n}`;
    top.kids.push(root(parseRaw(`<${top.name.replace(/Relationships$/, "Relationship")} Id="${name}" Type="${escapeXml(type)}" Target="${escapeXml(outside ? to : `/${to}`)}"${outside ? ' TargetMode="External"' : ""}/>`))!);
    return name;
  }
  async zip(): Promise<Uint8Array> {
    const { default: Zip } = await import("jszip");
    const zip = new Zip();
    // The same date as Word writes, so the file doesn't say when it was cleaned.
    const date = new Date(1980, 0, 1);
    for (const [path, b] of [...this.bytes].sort((a, z) => Number(z[0] === "[Content_Types].xml") - Number(a[0] === "[Content_Types].xml"))) {
      const p = this.parts.get(path);
      const now = p && writeRaw(p.nodes);
      zip.file(path, p && now !== p.was ? new TextEncoder().encode(now!.replace(/^(<\?xml[^>]*?encoding=["'])[^"']*/, "$1UTF-8")) : b, { date, createFolders: false });
    }
    return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  }
}

export const on = (t?: Tag, w = "w:") => !!t && !/^(0|false|off)$/.test(attr(t, `${w}val`) ?? "1");

export async function openFile(bytes: Uint8Array): Promise<WordFile> {
  const pkg = await openPackage(bytes);
  return new WordFile(pkg.parts, pkg.main);
}
