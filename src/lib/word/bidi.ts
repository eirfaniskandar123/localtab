/** Puts the words of a line in the order they're seen, for lines with Arabic or Hebrew. */
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const LTR = /[A-Za-z\u00c0-\u058f\u0900-\u1fff\u2c00-\ufaff]/;

interface Word {
  t: string;
  text: string;
}

export const hasRtl = (words: Word[]) => words.some((w) => RTL.test(w.text));

export function visualOrder<T extends Word>(words: T[], base: boolean): T[] {
  if (!words.length) return words;
  const dir = words.map((w): boolean | null => (RTL.test(w.text) ? true : LTR.test(w.text) || /\d/.test(w.text) ? false : null));
  // Spaces and signs follow the words around them when those agree, else the paragraph.
  for (let i = 0; i < dir.length; i++)
    if (dir[i] === null) {
      const before = i ? dir[i - 1] : base;
      const after = dir.slice(i).find((d) => d !== null) ?? base;
      dir[i] = before === after ? before : base;
    }
  const runs: { rtl: boolean; items: T[] }[] = [];
  words.forEach((w, i) => {
    const last = runs.at(-1);
    if (last && last.rtl === dir[i]) last.items.push(w);
    else runs.push({ rtl: dir[i]!, items: [w] });
  });
  const seen = runs.map((r) => (r.rtl ? r.items.toReversed() : r.items));
  return (base ? seen.toReversed() : seen).flat();
}
