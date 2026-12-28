/** Opening a .docx: a ZIP of XML parts that point to each other. */
import { type El, kids, parseXml } from "@/lib/sheet/xml";

/** A plain reason a Word file can't be opened. */
export class WordError extends Error {}

export const MAX_WORD_BYTES = 50 * 1024 * 1024;
/** What the parts may add up to once unpacked, so a trick file can't fill the memory. */
const MAX_OPEN = 600 * 1024 * 1024;

export const isWordFile = (name: string) => /\.(docx|docm|dotx|dotm)$/i.test(name);

export interface Rel {
  target: string;
  type: string;
  external: boolean;
}

export interface Package {
  /** Every part by its path, without the first slash. */
  parts: Map<string, Uint8Array>;
  xml: (path: string) => El | undefined;
  text: (path: string) => string | undefined;
  rels: (path: string) => Map<string, Rel>;
  /** The path of the document itself. */
  main: string;
  mime: (path: string) => string;
}

const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", jpe: "image/jpeg", gif: "image/gif", bmp: "image/bmp", tif: "image/tiff", tiff: "image/tiff", webp: "image/webp", svg: "image/svg+xml", emf: "image/x-emf", wmf: "image/x-wmf" };

export function decodeText(b: Uint8Array): string {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(b);
  return new TextDecoder().decode(b);
}

export async function openPackage(bytes: Uint8Array): Promise<Package> {
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new WordError("it’s an older .doc file, or it’s locked with a password. Open it in Word and save it as .docx without a password first");
  const { default: Zip } = await import("jszip");
  let zip: Awaited<ReturnType<typeof Zip.loadAsync>>;
  try {
    zip = await Zip.loadAsync(bytes);
  } catch {
    throw new WordError("it doesn’t open as a Word file");
  }
  const parts = new Map<string, Uint8Array>();
  let size = 0;
  for (const f of Object.values(zip.files)) {
    if (f.dir) continue;
    const say = (f as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0;
    size += say;
    if (size > MAX_OPEN) throw new WordError("it’s too large once it’s unpacked");
    parts.set(f.name.replace(/\\/g, "/").replace(/^\//, ""), await f.async("uint8array"));
  }
  const lower = new Map([...parts.keys()].map((k) => [k.toLowerCase(), k]));
  const real = (p: string) => (parts.has(p) ? p : (lower.get(p.toLowerCase()) ?? p));
  const text = (p: string) => {
    const b = parts.get(real(p));
    return b && decodeText(b);
  };
  const read = new Map<string, El | undefined>();
  const xml = (p: string) => {
    if (!read.has(p)) {
      const t = text(p);
      read.set(p, t === undefined ? undefined : parseXml(t));
    }
    return read.get(p);
  };
  const relCache = new Map<string, Map<string, Rel>>();
  const rels = (part: string) => {
    let map = relCache.get(part);
    if (map) return map;
    map = new Map();
    const dir = part.slice(0, part.lastIndexOf("/") + 1);
    for (const r of kids(xml(`${dir}_rels/${part.slice(dir.length)}.rels`), "Relationship")) {
      const external = r.a.TargetMode === "External";
      map.set(r.a.Id, { external, type: r.a.Type ?? "", target: external ? r.a.Target : real(resolvePath(dir, r.a.Target ?? "")) });
    }
    relCache.set(part, map);
    return map;
  };
  const main = [...rels("").values()].find((r) => /\/officeDocument$/.test(r.type))?.target ?? "word/document.xml";
  if (!xml(main)) throw new WordError(parts.has("xl/workbook.xml") ? "it’s a spreadsheet, not a Word file" : parts.has("ppt/presentation.xml") ? "it’s a presentation, not a Word file" : "it doesn’t open as a Word file");
  return { parts, xml, text, rels, main, mime: (p) => MIME[p.split(".").pop()!.toLowerCase()] ?? "" };
}

export function resolvePath(dir: string, target: string): string {
  if (target.startsWith("/")) return target.slice(1);
  const out = dir.split("/").filter(Boolean);
  for (const s of target.split("/")) {
    if (s === "..") out.pop();
    else if (s && s !== ".") out.push(s);
  }
  return out.join("/");
}
