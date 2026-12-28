/** What a photo says about where and how it was taken, and the same photo without it. Not a dot of the picture changes. */
export interface PhotoInfo {
  place: boolean;
  camera: string;
}

const u16 = (b: Uint8Array, i: number, le: boolean) => (le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1]);
const u32 = (b: Uint8Array, i: number, le: boolean) => (le ? u16(b, i, le) + u16(b, i + 2, le) * 65536 : u16(b, i, le) * 65536 + u16(b, i + 2, le));
const ascii = (b: Uint8Array, a: number, z: number) => String.fromCharCode(...b.subarray(a, z));

/** The parts of a JPG before the picture itself. */
function jpgParts(b: Uint8Array): { mark: number; at: number; end: number }[] {
  const out: { mark: number; at: number; end: number }[] = [];
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xff) {
    const mark = b[i + 1];
    if (mark === 0xff) {
      i++;
      continue;
    }
    if (mark === 0xda) break;
    const end = i + 2 + ((b[i + 2] << 8) | b[i + 3]);
    if (end > b.length || end < i + 4) return [];
    out.push({ mark, at: i, end });
    i = end;
  }
  return out;
}
function exif(b: Uint8Array): PhotoInfo & { turn: number } {
  const out = { place: false, camera: "", turn: 1 };
  if (b.length < 8) return out;
  const le = b[0] === 0x49;
  const start = u32(b, 4, le);
  const names: string[] = [];
  for (let k = 0, n = start + 2 <= b.length ? u16(b, start, le) : 0; k < n; k++) {
    const e = start + 2 + k * 12;
    if (e + 12 > b.length) break;
    const tag = u16(b, e, le);
    if (tag === 0x112) out.turn = u16(b, e + 8, le);
    if (tag === 0x8825) {
      const g = u32(b, e + 8, le);
      const count = g + 2 <= b.length ? u16(b, g, le) : 0;
      for (let q = 0; q < count && g + 2 + q * 12 + 12 <= b.length; q++) if (u16(b, g + 2 + q * 12, le) === 2) out.place = true;
    }
    if (tag === 0x10f || tag === 0x110) {
      const size = u32(b, e + 4, le);
      const at = size > 4 ? u32(b, e + 8, le) : e + 8;
      if (size < 100 && at + size <= b.length) names.push(ascii(b, at, at + size).split("\0")[0].trim());
    }
  }
  out.camera = names.filter(Boolean).join(" ");
  return out;
}
const isJpg = (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8;
const isPng = (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50;
const PNG_INFO = new Set(["eXIf", "tEXt", "iTXt", "zTXt", "tIME"]);

function pngParts(b: Uint8Array) {
  const out: { kind: string; at: number; end: number }[] = [];
  for (let i = 8; i + 12 <= b.length; ) {
    const end = i + 12 + u32(b, i, false);
    if (end > b.length) return [];
    out.push({ kind: ascii(b, i + 4, i + 8), at: i, end });
    i = end;
  }
  return out;
}
const isExif = (b: Uint8Array, p: { mark: number; at: number }) => p.mark === 0xe1 && ascii(b, p.at + 4, p.at + 8) === "Exif";

/** What the photo says, or nothing when it says nothing. */
export function photoInfo(b: Uint8Array): PhotoInfo | null {
  if (isJpg(b)) {
    const p = jpgParts(b).find((q) => isExif(b, q));
    const x = p && exif(b.subarray(p.at + 10, p.end));
    return x && (x.place || x.camera) ? { place: x.place, camera: x.camera } : null;
  }
  if (isPng(b)) {
    const p = pngParts(b).find((q) => q.kind === "eXIf");
    const x = p && exif(b.subarray(p.at + 8, p.end - 4));
    return x && (x.place || x.camera) ? { place: x.place, camera: x.camera } : null;
  }
  return null;
}

export function withoutInfo(b: Uint8Array): Uint8Array {
  const join = (list: Uint8Array[]) => {
    const out = new Uint8Array(list.reduce((a, x) => a + x.length, 0));
    list.reduce((at, x) => (out.set(x, at), at + x.length), 0);
    return out;
  };
  if (isJpg(b)) {
    const parts = jpgParts(b);
    if (!parts.length) return b;
    const x = parts.find((p) => isExif(b, p));
    const turn = x ? exif(b.subarray(x.at + 10, x.end)).turn : 1;
    // A photo that lies on its side keeps the one note that says so.
    const note = turn > 1 && turn < 9 ? Uint8Array.of(0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0) : new Uint8Array();
    const keep = parts.filter((p) => p.mark !== 0xe1 && p.mark !== 0xed && p.mark !== 0xfe);
    return join([b.subarray(0, 2), note, ...keep.map((p) => b.subarray(p.at, p.end)), b.subarray(parts.at(-1)!.end)]);
  }
  if (isPng(b)) {
    const parts = pngParts(b);
    return parts.length ? join([b.subarray(0, 8), ...parts.filter((p) => !PNG_INFO.has(p.kind)).map((p) => b.subarray(p.at, p.end))]) : b;
  }
  return b;
}
