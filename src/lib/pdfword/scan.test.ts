import { expect, it } from "vitest";
import type { Word } from "@/lib/office/pdf-tables";
import { Fonts } from "@/lib/word/fonts";
import { fragsOf } from "./blocks";
import { textOfLine } from "./paras";
import { typed } from "./scan";

/** Words of one line, with this much room between them. */
const line = (y: number, x: number, words: string, room: number): Word[] => {
  let at = x;
  return words.split(" ").map((s) => {
    const w = { s, x: at, y, w: s.length * 5.4, h: 9 };
    at += w.w + room;
    return w;
  });
};

it("sets scanned lines straight and keeps the reader’s words apart", () => {
  const out = typed([...line(100, 72, "This line starts here", 3), ...line(114, 73.8, "LLC, PhD, on 21, 2021", 0.1), ...line(150, 70.9, "3. [If it applies]", -0.3), ...line(180, 108, "Costs RM12,500 here", 3)], new Fonts());
  const lines = Map.groupBy(out, (w) => w.y);
  expect([...lines.values()].map((l) => textOfLine({ frags: fragsOf(l) } as Parameters<typeof textOfLine>[0]))).toEqual(["This line starts here", "LLC, PhD, on 21, 2021", "3. [If it applies]", "Costs RM12,500 here"]);
  expect([...lines.values()].map((l) => Math.round(l[0].x * 10) / 10)).toEqual([72, 72, 72, 108]);
});
