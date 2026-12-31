import { describe, expect, it } from "vitest";
import { pageNumbers, perPage } from "./pages";

describe("pageNumbers", () => {
  it("shows every page when they fit", () => {
    expect(pageNumbers(2, 5, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageNumbers(1, 1, 7)).toEqual([1]);
  });
  it("leaves gaps at the start, in the middle and at the end", () => {
    expect(pageNumbers(1, 19, 7)).toEqual([1, 2, 3, 4, 5, 0, 19]);
    expect(pageNumbers(9, 19, 7)).toEqual([1, 0, 8, 9, 10, 0, 19]);
    expect(pageNumbers(19, 19, 7)).toEqual([1, 0, 15, 16, 17, 18, 19]);
    expect(pageNumbers(9, 32, 5)).toEqual([1, 0, 9, 0, 32]);
  });
  it("always has the page, its slots, and no gap that hides nothing", () => {
    for (const slots of [5, 7] as const)
      for (let total = slots + 1; total < 40; total++)
        for (let page = 1; page <= total; page++) {
          const list = pageNumbers(page, total, slots);
          expect(list).toHaveLength(slots);
          expect(list).toContain(page);
          list.forEach((n, i) => {
            if (!n) expect(list[i + 1] - list[i - 1]).toBeGreaterThan(1);
            else if (list[i - 1]) expect(n - list[i - 1]).toBe(1);
          });
        }
  });
});

it("perPage fills its rows", () => {
  expect(perPage(3, 48)).toBe(48);
  expect(perPage(7, 80)).toBe(77);
  expect(perPage(8, 80)).toBe(80);
});
