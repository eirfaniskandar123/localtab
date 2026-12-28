import { expect, it } from "vitest";
import { counter, onlyInk } from "./ink";

const OPS = { save: 1, clip: 2, eoClip: 3, endPath: 4, constructPath: 5, showText: 6, showSpacedText: 7, paintImageXObject: 8, fill: 9 };
const list = {
  fnArray: [OPS.save, OPS.constructPath, OPS.showText, OPS.clip, OPS.constructPath, OPS.paintImageXObject, OPS.constructPath],
  argsArray: [null, [OPS.fill], [], null, [OPS.endPath], ["a"], [OPS.fill]],
};
const nameOf = (at: number) => {
  const next = counter(OPS);
  return list.fnArray.map((fn, i) => next(fn, list.argsArray[i]))[at]![0];
};

it("draws the picked things only", () => {
  const keep = onlyInk(new Set([nameOf(5)]), OPS);
  // The shape after a clip order stays, or PDF.js would have nothing to clip to.
  expect(list.fnArray.map((_, i) => keep(i, list))).toEqual([true, false, false, true, true, true, false]);
});

it("gives a thing the same name when PDF.js has left out orders that draw nothing", () => {
  const next = counter(OPS);
  const short = list.fnArray.filter((fn) => fn !== OPS.save);
  expect(short.map((fn, i) => next(fn, list.argsArray[i + 1])?.[0]).filter(Boolean)).toEqual([1, 2, 4, 5, 6].map(nameOf));
});
