/** The letter map and widths of a TrueType font, read straight from its tables. */
export interface Ttf {
  bytes: Uint8Array;
  upem: number;
  /** The glyph for a code point, 0 when the font doesn't have it. */
  glyph: (cp: number) => number;
  /** A letter's width, in thousandths of the font size. */
  width: (cp: number) => number;
}

export function readTtf(bytes: Uint8Array): Ttf {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const t: Record<string, number> = {};
  for (let i = 0; i < v.getUint16(4); i++) {
    const o = 12 + i * 16;
    t[String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3])] = v.getUint32(o + 8);
  }
  const upem = v.getUint16(t.head + 18);
  const nh = v.getUint16(t.hhea + 34);
  let four = 0;
  let twelve = 0;
  for (let i = 0; i < v.getUint16(t.cmap + 2); i++) {
    const o = t.cmap + v.getUint32(t.cmap + 8 + i * 8);
    const f = v.getUint16(o);
    if (f === 4) four = o;
    if (f === 12) twelve = o;
  }
  const cache = new Map<number, number>();
  const find = (cp: number): number => {
    if (twelve) {
      let lo = 0;
      let hi = v.getUint32(twelve + 12) - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const o = twelve + 16 + mid * 12;
        if (cp < v.getUint32(o)) hi = mid - 1;
        else if (cp > v.getUint32(o + 4)) lo = mid + 1;
        else return v.getUint32(o + 8) + cp - v.getUint32(o);
      }
      return 0;
    }
    if (!four || cp > 0xffff) return 0;
    const n = v.getUint16(four + 6) / 2;
    for (let i = 0; i < n; i++) {
      if (cp > v.getUint16(four + 14 + i * 2)) continue;
      const so = four + 16 + n * 2 + i * 2;
      const start = v.getUint16(so);
      if (cp < start) return 0;
      const delta = v.getUint16(so + n * 2);
      const ra = so + n * 4;
      const ro = v.getUint16(ra);
      if (!ro) return (cp + delta) & 0xffff;
      const g = v.getUint16(ra + ro + (cp - start) * 2);
      return g ? (g + delta) & 0xffff : 0;
    }
    return 0;
  };
  const glyph = (cp: number) => {
    let g = cache.get(cp);
    if (g === undefined) cache.set(cp, (g = find(cp)));
    return g;
  };
  return { bytes, upem, glyph, width: (cp) => (v.getUint16(t.hmtx + Math.min(glyph(cp), nh - 1) * 4) * 1000) / upem };
}
