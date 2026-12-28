/** Equations written out on one line, like (a+b)/2, with small raised and lowered letters where Word has them. */
import { type El, kid, kids, textOf } from "@/lib/sheet/xml";

export interface MathPiece {
  text: string;
  vert?: "super" | "sub";
  italic?: boolean;
}

export function mathPieces(el: El | undefined, vert?: "super" | "sub"): MathPiece[] {
  const out: MathPiece[] = [];
  const put = (text: string, v = vert, italic = false) => {
    if (text) out.push({ text, ...(v && { vert: v }), ...(italic && { italic }) });
  };
  const inside = (e: El | undefined, v = vert) => out.push(...mathPieces(e, v));
  /** In brackets when it's more than one letter or number. */
  const group = (e: El | undefined) => {
    const t = textOf(e).trim();
    const plain = /^(\p{L}|[\d.,]+)$/u.test(t);
    if (!plain) put("(");
    inside(e);
    if (!plain) put(")");
  };
  for (const k of kids(el)) {
    switch (k.n) {
      case "r": {
        const t = kids(k, "t").map(textOf).join("");
        const upright = kid(kid(k, "rPr"), "sty")?.a.val === "p" || !/\p{L}/u.test(t);
        put(t, vert, !upright);
        break;
      }
      case "f": group(kid(k, "num")); put("/"); group(kid(k, "den")); break;
      case "sSup": inside(kid(k, "e")); inside(kid(k, "sup"), "super"); break;
      case "sSub": inside(kid(k, "e")); inside(kid(k, "sub"), "sub"); break;
      case "sSubSup": inside(kid(k, "e")); inside(kid(k, "sub"), "sub"); inside(kid(k, "sup"), "super"); break;
      case "rad": { const d = kid(k, "deg"); if (textOf(d).trim()) inside(d, "super"); put("√"); group(kid(k, "e")); break; }
      case "nary": put(kid(kid(k, "naryPr"), "chr")?.a.val || "∫"); inside(kid(k, "sub"), "sub"); inside(kid(k, "sup"), "super"); inside(kid(k, "e")); break;
      case "d": {
        const p = kid(k, "dPr");
        put(kid(p, "begChr")?.a.val ?? "(");
        kids(k, "e").forEach((e, i) => { if (i) put(kid(p, "sepChr")?.a.val ?? "|"); inside(e); });
        put(kid(p, "endChr")?.a.val ?? ")");
        break;
      }
      case "m": put("["); kids(k, "mr").forEach((r, i) => { if (i) put("; "); kids(r, "e").forEach((e, j) => { if (j) put(", "); inside(e); }); }); put("]"); break;
      case "eqArr": kids(k, "e").forEach((e, i) => { if (i) put("; "); inside(e); }); break;
      case "func": inside(kid(k, "fName")); put(" "); inside(kid(k, "e")); break;
      case "limLow": inside(kid(k, "e")); inside(kid(k, "lim"), "sub"); break;
      case "limUpp": inside(kid(k, "e")); inside(kid(k, "lim"), "super"); break;
      default: if (!/Pr$/.test(k.n)) inside(k);
    }
  }
  return out;
}
