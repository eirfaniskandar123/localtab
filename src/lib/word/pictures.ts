/** The pictures inside a Word file, as they were put in. */
import { emfParts } from "./emf";
import { openPackage } from "./package";

export interface WordPicture {
  /** Its place in the file. */
  ref: string;
  /** "Photo 3.jpg", numbered in the order of the document. */
  name: string;
  mime: string;
  bytes: Uint8Array;
  /** Where it stands. */
  where: "body" | "header" | "note" | "unused";
  /** The words the writer gave it for people who can't see it. */
  alt?: string;
}

const KIND: [RegExp, string, string][] = [
  [/^image\/jpeg$/, "jpg", "image/jpeg"],
  [/^image\/png$/, "png", "image/png"],
  [/^image\/gif$/, "gif", "image/gif"],
  [/^image\/bmp$/, "bmp", "image/bmp"],
  [/^image\/tiff$/, "tif", "image/tiff"],
  [/^image\/webp$/, "webp", "image/webp"],
  [/^image\/svg\+xml$/, "svg", "image/svg+xml"],
  [/emf/, "emf", "image/x-emf"],
  [/wmf/, "wmf", "image/x-wmf"],
];

/** The type by the first bytes, since the name is sometimes wrong. */
function typeOf(b: Uint8Array, mime: string): [string, string] {
  const s = String.fromCharCode(...b.subarray(0, 12));
  if (b[0] === 0xff && b[1] === 0xd8) return ["jpg", "image/jpeg"];
  if (s.startsWith("\x89PNG")) return ["png", "image/png"];
  if (s.startsWith("GIF8")) return ["gif", "image/gif"];
  if (s.startsWith("BM")) return ["bmp", "image/bmp"];
  if (s.startsWith("RIFF") && s.slice(8) === "WEBP") return ["webp", "image/webp"];
  const k = KIND.find(([r]) => r.test(mime));
  return k ? [k[1], k[2]] : ["", "application/octet-stream"];
}

export async function wordPictures(bytes: Uint8Array): Promise<WordPicture[]> {
  const pkg = await openPackage(bytes);
  const found = new Map<string, WordPicture>();
  const take = (ref: string, where: WordPicture["where"], alt?: string) => {
    const b = pkg.parts.get(ref);
    if (!b?.length) return;
    const was = found.get(ref);
    if (was) {
      was.alt ||= alt;
      return;
    }
    const [, mime] = typeOf(b, pkg.mime(ref));
    found.set(ref, { ref, name: "", mime, bytes: b, where, ...(alt && { alt }) });
  };
  const read = (part: string, where: WordPicture["where"]) => {
    const text = pkg.text(part);
    if (!text) return;
    const rels = pkg.rels(part);
    // In the order of the text. A picture's words come in its docPr, just before it.
    let alt = "";
    for (const m of text.matchAll(/<(?:\w+:)?(docPr|blip|imagedata|svgBlip|shape)\b([^>]*)>/g)) {
      const a = (n: string) => new RegExp(`\\b${n}="([^"]*)"`).exec(m[2])?.[1];
      if (m[1] === "docPr") alt = a("descr") ?? "";
      else if (m[1] === "shape") alt = a("alt") ?? "";
      else {
        const rel = rels.get(a("r:embed") ?? a("r:id") ?? "");
        if (rel && !rel.external) take(rel.target, where, words(alt));
      }
    }
  };
  read(pkg.main, "body");
  const others = [...pkg.rels(pkg.main).values()];
  for (const r of others) if (/\/(header|footer)$/.test(r.type)) read(r.target, "header");
  for (const r of others) if (/\/(footnotes|endnotes)$/.test(r.type)) read(r.target, "note");
  for (const ref of pkg.parts.keys()) if (/^word\/media\//.test(ref)) take(ref, "unused");

  const list = [...found.values()];
  const pad = String(list.length).length;
  list.forEach((p, i) => (p.name = `Picture ${String(i + 1).padStart(pad, "0")}.${typeOf(p.bytes, p.mime)[0] || p.ref.split(".").pop()}`));
  return list;
}

const words = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim() || undefined;

/** The largest picture kept inside an old Windows drawing, as a PNG. */
export function insideEmf(bytes: Uint8Array): Uint8Array | null {
  let best: Uint8Array | null = null;
  emfParts(bytes, 100, 100, (png) => {
    if (!best || png.length > best.length) best = png;
    return "";
  });
  return best;
}
