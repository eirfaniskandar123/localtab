/**
 * Which drawing orders a picture keeps.
 * PDF.js joins some orders before it draws a page, so their places differ from the list it gives out.
 * What stays the same is their order within a kind: the third piece of text is the third in both.
 */
type Ops = Record<string, number>;

const TEXT = 1e8;
const SHAPE = 2e8;
const IMAGE = 3e8;

/** Goes through drawing orders one by one and gives the first name and the number of things each one draws. */
export function counter(OPS: Ops): (fn: number, args: unknown) => [first: number, count: number] | null {
  let [text, shape, image] = [0, 0, 0];
  const many = (n: number | undefined): [number, number] => {
    const count = Math.max(1, Math.floor(n ?? 1));
    image += count;
    return [IMAGE + image - count, count];
  };
  return (fn, args) => {
    const g = args as ArrayLike<ArrayLike<unknown> | undefined> | null;
    switch (fn) {
      case OPS.showText: case OPS.showSpacedText: return [TEXT + text++, 1];
      case OPS.constructPath: return [SHAPE + shape++, 1];
      case OPS.paintImageXObject: case OPS.paintInlineImageXObject: case OPS.paintImageMaskXObject: case OPS.paintSolidColorImageMask: case OPS.shadingFill: return many(1);
      case OPS.paintInlineImageXObjectGroup: return many(g?.[1]?.length);
      case OPS.paintImageMaskXObjectGroup: return many(g?.[0]?.length);
      case OPS.paintImageXObjectRepeat: return many((g?.[3]?.length ?? 2) / 2);
      case OPS.paintImageMaskXObjectRepeat: return many((g?.[5]?.length ?? 2) / 2);
      default: return null;
    }
  };
}

/** The filter for PDF.js that draws only these things. */
export function onlyInk(only: ReadonlySet<number>, OPS: Ops): (index: number, list: { fnArray: number[]; argsArray: unknown[] }) => boolean {
  const next = counter(OPS);
  const keep: boolean[] = [];
  let clip = false;
  return (index, list) => {
    while (keep.length <= index) {
      const i = keep.length;
      const fn = list.fnArray[i];
      const d = next(fn, list.argsArray[i]);
      let ok = !d;
      if (d) for (let k = 0; k < d[1] && !ok; k++) ok = only.has(d[0] + k);
      if (fn === OPS.clip || fn === OPS.eoClip) clip = true;
      else if (fn === OPS.constructPath) {
        // The shape after a clip order sets the edges for what follows. Without it, PDF.js has nothing to clip to.
        ok ||= clip;
        clip = false;
      }
      keep.push(ok);
    }
    return keep[index];
  };
}
