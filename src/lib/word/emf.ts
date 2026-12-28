/**
 * Old Windows drawings (EMF), often logos and the icons of files put into a Word file. The common parts are
 * turned into shapes, text and pictures: outlines, lines, text in one look and bitmaps.
 */
import type { Block, Part, RunProps } from "./model";

type Pt = [number, number];
type M = [number, number, number, number, number, number];
interface Pen { color: string; w: number; none: boolean }
interface State {
  pen: Pen;
  fill: string | null;
  font: { name: string; h: number; bold: boolean; italic: boolean; turn: number };
  color: string;
  align: number;
  m: M;
  wo: Pt; we: Pt; vo: Pt; ve: Pt;
  at: Pt;
}

const mul = (a: M, b: M): M => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];

/** A drawing as parts in a box of w by h, or null when it can't be read. `keep` stores a picture and gives its name. */
export function emfParts(bytes: Uint8Array, w: number, h: number, keep: (png: Uint8Array) => string): Part[] | null {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 88 || v.getUint32(0, true) !== 1 || v.getUint32(40, true) !== 0x464d4520) return null;
  const i32 = (o: number) => v.getInt32(o, true);
  const u32 = (o: number) => v.getUint32(o, true);
  // The frame is in hundredths of a millimetre, and the drawing in dots of the screen it was made on.
  const dots: Pt = [i32(72), i32(76)];
  const mm: Pt = [i32(80), i32(84)];
  const fx = (i32(24) / 100 / (mm[0] || 1)) * dots[0];
  const fy = (i32(28) / 100 / (mm[1] || 1)) * dots[1];
  const fw = ((i32(32) - i32(24)) / 100 / (mm[0] || 1)) * dots[0];
  const fh = ((i32(36) - i32(28)) / 100 / (mm[1] || 1)) * dots[1];
  if (!(fw > 0) || !(fh > 0)) return null;
  const sx = w / fw;
  const sy = h / fh;
  const rgb = (o: number) => [bytes[o], bytes[o + 1], bytes[o + 2]].map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
  const out: Part[] = [];
  const objects = new Map<number, { pen?: Pen; fill?: string | null; font?: State["font"] }>();
  let s: State = { pen: { color: "000000", w: 1, none: false }, fill: "FFFFFF", font: { name: "Arial", h: 12, bold: false, italic: false, turn: 0 }, color: "000000", align: 0, m: [1, 0, 0, 1, 0, 0], wo: [0, 0], we: [1, 1], vo: [0, 0], ve: [1, 1], at: [0, 0] };
  let mode = 1;
  const stack: State[] = [];
  let path: { pts: (string | number)[][] } | null = null;
  let done: (string | number)[][] = [];

  const scale = (): Pt => (mode === 7 || mode === 8 ? [s.ve[0] / (s.we[0] || 1), s.ve[1] / (s.we[1] || 1)] : [1, 1]);
  const map = (x: number, y: number): Pt => {
    const X = x * s.m[0] + y * s.m[2] + s.m[4];
    const Y = x * s.m[1] + y * s.m[3] + s.m[5];
    const [kx, ky] = scale();
    return [((X - s.wo[0]) * kx + s.vo[0] - fx) * sx, ((Y - s.wo[1]) * ky + s.vo[1] - fy) * sy];
  };
  const size = (n: number) => Math.abs(n * scale()[1] * Math.hypot(s.m[2], s.m[3]) * sy);
  const u = (p: Pt): Pt => [p[0] / w, p[1] / h];
  const shape = (d: (string | number)[][], fill: boolean, stroke: boolean) => {
    if (d.length < 2) return;
    const f = fill && s.fill ? s.fill : undefined;
    const line = stroke && !s.pen.none ? { color: s.pen.color, w: Math.max(0.25, size(s.pen.w)) } : undefined;
    if (f || line) out.push({ x: 0, y: 0, w, h, shape: { kind: "path", path: d, ...(f && { fill: f }), ...(line && { stroke: line }) } });
  };
  const add = (d: (string | number)[][], fill: boolean, stroke: boolean) => {
    if (path) path.pts.push(...d);
    else shape(d, fill, stroke);
  };
  const points = (o: number, n: number, short: boolean): Pt[] => Array.from({ length: n }, (_, i) => (short ? map(v.getInt16(o + i * 4, true), v.getInt16(o + i * 4 + 2, true)) : map(i32(o + i * 8), i32(o + i * 8 + 4))));
  const lines = (p: Pt[], close: boolean, start = true) => [...p.map((q, i) => [i || !start ? "L" : "M", ...u(q)]), ...(close ? [["Z"]] : [])];
  const curves = (p: Pt[], start: boolean) => {
    const d: (string | number)[][] = start ? [["M", ...u(p[0])]] : [];
    for (let i = start ? 1 : 0; i + 2 < p.length; i += 3) d.push(["C", ...u(p[i]), ...u(p[i + 1]), ...u(p[i + 2])]);
    return d;
  };

  const picture = (rec: number, x: number, y: number, cx: number, cy: number, src: [number, number, number, number], offInfo: number, offBits: number, sizeBits: number, alpha: boolean) => {
    if (!offInfo || !sizeBits) return;
    const img = dib(bytes, rec + offInfo, rec + offBits, alpha);
    if (!img) return;
    const [a, b] = [map(x, y), map(x + cx, y + cy)];
    const crop = src[2] > 0 && src[3] > 0 && (src[2] < img.w || src[3] < img.h) ? ([src[0] / img.w, src[1] / img.h, 1 - (src[0] + src[2]) / img.w, 1 - (src[1] + src[3]) / img.h].map((c) => Math.max(0, c)) as [number, number, number, number]) : undefined;
    out.push({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), h: Math.abs(b[1] - a[1]), picture: { ref: keep(png(img.w, img.h, img.rgba)), ...(crop?.some((c) => c > 0.001) && { crop }) } });
  };

  for (let p = 0, guard = 0; p + 8 <= bytes.length && guard < 200000; guard++) {
    const t = u32(p);
    const len = u32(p + 4);
    if (len < 8 || p + len > bytes.length || t === 14) break;
    const o = p + 8;
    try {
      switch (t) {
        case 9: s.we = [i32(o), i32(o + 4)]; break;
        case 10: s.wo = [i32(o), i32(o + 4)]; break;
        case 11: s.ve = [i32(o), i32(o + 4)]; break;
        case 12: s.vo = [i32(o), i32(o + 4)]; break;
        case 17: mode = u32(o); break;
        case 22: s.align = u32(o); break;
        case 24: s.color = rgb(o); break;
        case 27: s.at = [i32(o), i32(o + 4)]; if (path) path.pts.push(["M", ...u(map(...s.at))]); break;
        case 33: stack.push({ ...s }); break;
        case 34: { let n = -i32(o); while (n-- > 0 && stack.length) s = stack.pop()!; break; }
        case 35: case 36: {
          const x = [0, 1, 2, 3, 4, 5].map((k) => v.getFloat32(o + k * 4, true)) as M;
          const how = t === 36 ? u32(o + 24) : 4;
          s.m = how === 1 ? [1, 0, 0, 1, 0, 0] : how === 2 ? mul(x, s.m) : how === 3 ? mul(s.m, x) : x;
          break;
        }
        case 37: {
          const id = u32(o);
          if (id >= 0x80000000) {
            const k = id & 0xff;
            if (k <= 4) s.fill = ["FFFFFF", "C0C0C0", "808080", "404040", "000000"][k];
            else if (k === 5) s.fill = null;
            else if (k === 6 || k === 7) s.pen = { color: k === 6 ? "FFFFFF" : "000000", w: 1, none: false };
            else if (k === 8) s.pen = { ...s.pen, none: true };
          } else {
            const x = objects.get(id);
            if (x?.pen) s.pen = x.pen;
            if (x?.fill !== undefined) s.fill = x.fill;
            if (x?.font) s.font = x.font;
          }
          break;
        }
        case 38: objects.set(u32(o), { pen: { none: (u32(o + 4) & 0xf) === 5, w: i32(o + 8), color: rgb(o + 16) } }); break;
        case 95: objects.set(u32(o), { pen: { none: (u32(o + 20) & 0xf) === 5, w: u32(o + 24), color: rgb(o + 32) } }); break;
        case 39: objects.set(u32(o), { fill: u32(o + 4) === 1 ? null : rgb(o + 8) }); break;
        case 40: objects.delete(u32(o)); break;
        case 82: {
          let name = "";
          for (let k = 0; k < 32; k++) { const c = v.getUint16(o + 4 + 28 + k * 2, true); if (!c) break; name += String.fromCharCode(c); }
          const lh = i32(o + 4);
          // A height above 0 is the whole line, below 0 the letters.
          objects.set(u32(o), { font: { name: name || "Arial", h: lh < 0 ? -lh : lh ? lh * 0.87 : 12, turn: i32(o + 12) / 10, bold: i32(o + 20) >= 600, italic: !!bytes[o + 24] } });
          break;
        }
        case 43: { const [a, b] = [map(i32(o), i32(o + 4)), map(i32(o + 8), i32(o + 12))]; add(lines([a, [b[0], a[1]], b, [a[0], b[1]]], true), true, true); break; }
        case 42: {
          const [a, b] = [map(i32(o), i32(o + 4)), map(i32(o + 8), i32(o + 12))];
          const [cx, cy, rx, ry] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / 2, (b[1] - a[1]) / 2];
          const k = 0.5523;
          add([["M", ...u([cx + rx, cy])], ["C", ...u([cx + rx, cy + ry * k]), ...u([cx + rx * k, cy + ry]), ...u([cx, cy + ry])], ["C", ...u([cx - rx * k, cy + ry]), ...u([cx - rx, cy + ry * k]), ...u([cx - rx, cy])], ["C", ...u([cx - rx, cy - ry * k]), ...u([cx - rx * k, cy - ry]), ...u([cx, cy - ry])], ["C", ...u([cx + rx * k, cy - ry]), ...u([cx + rx, cy - ry * k]), ...u([cx + rx, cy])], ["Z"]], true, true);
          break;
        }
        case 54: { const q: Pt = [i32(o), i32(o + 4)]; add(path ? [["L", ...u(map(...q))]] : [["M", ...u(map(...s.at))], ["L", ...u(map(...q))]], false, true); s.at = q; break; }
        case 2: case 3: case 4: case 5: case 6: case 85: case 86: case 87: case 88: case 89: {
          const short = t > 80;
          const kind = short ? t - 83 : t;
          const n = u32(o + 16);
          if (n > 100000) break;
          const q = points(o + 20, n, short);
          if (!q.length) break;
          const onward = kind === 5 || kind === 6;
          const lead = onward && !path ? [["M", ...u(map(...s.at))]] : [];
          add([...lead, ...(kind === 2 || kind === 5 ? curves(q, !onward) : lines(q, kind === 3, !onward))], kind === 3, true);
          if (onward) { const z = o + 20 + (n - 1) * (short ? 4 : 8); s.at = short ? [v.getInt16(z, true), v.getInt16(z + 2, true)] : [i32(z), i32(z + 4)]; }
          break;
        }
        case 7: case 8: case 90: case 91: {
          const short = t > 80;
          const close = t === 8 || t === 91;
          const n = u32(o + 16);
          if (n > 20000) break;
          let z = o + 24 + n * 4;
          const d: (string | number)[][] = [];
          for (let k = 0; k < n; k++) {
            const c = u32(o + 24 + k * 4);
            d.push(...lines(points(z, c, short), close));
            z += c * (short ? 4 : 8);
          }
          add(d, close, true);
          break;
        }
        case 59: path = { pts: [] }; break;
        case 60: done = path?.pts ?? []; path = null; break;
        case 61: path?.pts.push(["Z"]); break;
        case 62: shape(done, true, false); break;
        case 63: shape(done, true, true); break;
        case 64: shape(done, false, true); break;
        case 76: {
          if (u32(p + 84 + 4)) { picture(p, i32(p + 24), i32(p + 28), i32(p + 32), i32(p + 36), [i32(p + 44), i32(p + 48), i32(p + 32), i32(p + 36)], u32(p + 84), u32(p + 92), u32(p + 96), false); break; }
          // Without a picture it fills a box.
          const op = u32(p + 40);
          const c = op === 0x00f00021 ? s.fill : op === 0x00ff0062 ? "FFFFFF" : op === 0x42 ? "000000" : null;
          const [a, b] = [map(i32(p + 24), i32(p + 28)), map(i32(p + 24) + i32(p + 32), i32(p + 28) + i32(p + 36))];
          if (c) out.push({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), h: Math.abs(b[1] - a[1]), shape: { kind: "rect", fill: c } });
          break;
        }
        case 77: case 114: picture(p, i32(p + 24), i32(p + 28), i32(p + 32), i32(p + 36), [i32(p + 44), i32(p + 48), i32(p + 100), i32(p + 104)], u32(p + 84), u32(p + 92), u32(p + 96), t === 114 && bytes[p + 43] === 1); break;
        case 81: picture(p, i32(p + 24), i32(p + 28), i32(p + 72), i32(p + 76), [i32(p + 32), i32(p + 36), i32(p + 40), i32(p + 44)], u32(p + 48), u32(p + 56), u32(p + 60), false); break;
        case 83: case 84: {
          const n = u32(p + 44);
          const at = p + u32(p + 48);
          if (!n || n > 4000) break;
          let text = "";
          for (let k = 0; k < n; k++) text += String.fromCharCode(t === 84 ? v.getUint16(at + k * 2, true) : bytes[at + k]);
          // Letters given by their number in a font can't be read.
          if (u32(p + 52) & 0x10 || !text.trim()) break;
          const z = size(s.font.h);
          const q = map(...((s.align & 1 ? s.at : [i32(p + 36), i32(p + 40)]) as Pt));
          const side = s.align & 6;
          const base = s.align & 24;
          const top = base === 24 ? q[1] - z * 0.93 : base === 8 ? q[1] - z * 1.15 : q[1];
          const r: RunProps = { font: s.font.name.replace(/^@/, ""), size: Math.max(1, z), bold: s.font.bold, italic: s.font.italic, color: s.color };
          const wide = n * z * 1.2 + 20;
          const blocks: Block[] = [{ t: "p", props: { align: side === 6 ? "center" : side === 2 ? "right" : "left", left: 0, right: 0, first: 0, before: 0, after: 0, line: { rule: "auto", value: 1 }, widow: false, tabs: [], style: "" }, items: [{ t: "text", text, props: r }], mark: r }];
          out.push({ x: side === 6 ? q[0] - wide / 2 : side === 2 ? q[0] - wide : q[0], y: top, w: wide, h: z * 1.2, shape: { kind: "rect", text: { blocks, inset: [0, 0, 0, 0], anchor: "top" } } });
          break;
        }
      }
    } catch {
      // A damaged record is left out.
    }
    p += len;
  }
  return out.length ? out : null;
}

/** A Windows bitmap as plain pixels. */
function dib(b: Uint8Array, info: number, bits: number, alpha: boolean): { w: number; h: number; rgba: Uint8Array } | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const head = v.getUint32(info, true);
  if (head < 40) return null;
  const w = v.getInt32(info + 4, true);
  const H = v.getInt32(info + 8, true);
  const h = Math.abs(H);
  const depth = v.getUint16(info + 14, true);
  const how = v.getUint32(info + 16, true);
  if (!(w > 0 && h > 0) || w * h > 40e6 || (how !== 0 && how !== 3) || ![1, 4, 8, 16, 24, 32].includes(depth)) return null;
  const row = Math.ceil((w * depth) / 32) * 4;
  if (bits + row * h > b.length) return null;
  const pal = info + head;
  const rgba = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const from = bits + (H > 0 ? h - 1 - y : y) * row;
    for (let x = 0; x < w; x++) {
      const to = (y * w + x) * 4;
      let p = 0;
      let a = 255;
      if (depth <= 8) {
        const i = depth === 8 ? b[from + x] : depth === 4 ? (b[from + (x >> 1)] >> (x & 1 ? 0 : 4)) & 15 : (b[from + (x >> 3)] >> (7 - (x & 7))) & 1;
        p = pal + i * 4;
      } else if (depth === 16) {
        const c = v.getUint16(from + x * 2, true);
        rgba[to] = ((c >> 10) & 31) * 8.226;
        rgba[to + 1] = ((c >> 5) & 31) * 8.226;
        rgba[to + 2] = (c & 31) * 8.226;
        rgba[to + 3] = 255;
        continue;
      } else {
        p = from + (x * depth) / 8;
        if (depth === 32 && alpha) a = b[p + 3];
      }
      // Colours come already darkened by their alpha.
      const k = a && a < 255 ? 255 / a : 1;
      rgba[to] = Math.min(255, b[p + 2] * k);
      rgba[to + 1] = Math.min(255, b[p + 1] * k);
      rgba[to + 2] = Math.min(255, b[p] * k);
      rgba[to + 3] = a;
    }
  }
  return { w, h, rgba };
}

let table: Uint32Array | undefined;
function crc(b: Uint8Array): number {
  if (!table) {
    table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[i] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A PNG without compression. The PDF compresses it. */
export function png(w: number, h: number, rgba: Uint8Array): Uint8Array {
  const row = w * 4 + 1;
  const raw = new Uint8Array(row * h);
  for (let y = 0; y < h; y++) raw.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), y * row + 1);
  const blocks = Math.ceil(raw.length / 65535) || 1;
  const z = new Uint8Array(2 + raw.length + blocks * 5 + 4);
  z.set([0x78, 1]);
  let o = 2;
  for (let i = 0; i < blocks; i++) {
    const part = raw.subarray(i * 65535, (i + 1) * 65535);
    z.set([i === blocks - 1 ? 1 : 0, part.length & 255, part.length >> 8, ~part.length & 255, (~part.length >> 8) & 255], o);
    z.set(part, o + 5);
    o += part.length + 5;
  }
  let [a, c] = [1, 0];
  for (let i = 0; i < raw.length; ) {
    const end = Math.min(raw.length, i + 3800);
    for (; i < end; i++) { a += raw[i]; c += a; }
    a %= 65521;
    c %= 65521;
  }
  new DataView(z.buffer).setUint32(o, ((c << 16) | a) >>> 0);
  const chunk = (type: string, d: Uint8Array) => {
    const out = new Uint8Array(d.length + 12);
    const v = new DataView(out.buffer);
    v.setUint32(0, d.length);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(d, 8);
    v.setUint32(d.length + 8, crc(out.subarray(4, d.length + 8)));
    return out;
  };
  const head = new Uint8Array(13);
  const hv = new DataView(head.buffer);
  hv.setUint32(0, w);
  hv.setUint32(4, h);
  head.set([8, 6], 8);
  const parts = [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", z), chunk("IEND", new Uint8Array())];
  const all = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  let at = 0;
  for (const x of parts) { all.set(x, at); at += x.length; }
  return all;
}
