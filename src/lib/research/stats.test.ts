import { describe, expect, it } from "vitest";
import { columnNumbers } from "@/lib/data/clean";
import { compare, effectWord, histogram, parseNumbers, quantile, summarise, tCdf, tQuantile } from "./stats";

describe("parseNumbers", () => {
  it("reads numbers split by commas, spaces, tabs and new lines, and lists what it skipped", () => {
    expect(parseNumbers("1, 2.5\n-3\t4e2; .5 +6 −7 12%")).toEqual({ nums: [1, 2.5, -3, 400, 0.5, 6, -7, 12], skipped: [] });
    expect(parseNumbers("score 10 n/a 20")).toEqual({ nums: [10, 20], skipped: ["score", "n/a"] });
  });

  it("reads 1,200 as one number when spaces or new lines separate the numbers", () => {
    expect(parseNumbers("1,200 1,350 980")).toEqual({ nums: [1200, 1350, 980], skipped: [], grouped: { as: "1,200", thousands: true } });
    expect(parseNumbers("1,200, 1,350").nums).toEqual([1200, 1350]);
    expect(parseNumbers("−1,200.50\n2,000").nums).toEqual([-1200.5, 2000]);
    expect(parseNumbers("120,000; 250,000").nums).toEqual([120000, 250000]);
    expect(parseNumbers("12,500%\t1,000,000").nums).toEqual([12500, 1000000]);
  });

  it("keeps commas as separators when the text could be a list", () => {
    expect(parseNumbers("165,172,180")).toEqual({ nums: [165, 172, 180], skipped: [] });
    expect(parseNumbers("165,172\n180,175").nums).toEqual([165, 172, 180, 175]);
    expect(parseNumbers("100,200,300\n45,60,70").nums).toEqual([100, 200, 300, 45, 60, 70]);
    expect(parseNumbers("12,14,15 16").nums).toEqual([12, 14, 15, 16]);
    expect(parseNumbers("0,500 1,5").nums).toEqual([0, 500, 1, 5]);
    expect(parseNumbers("1,200")).toEqual({ nums: [1, 200], skipped: [], grouped: { as: "1,200", thousands: false } });
  });

  it("skips money with a thousands comma whole, and never counts its last digits", () => {
    expect(parseNumbers("$1,200 50")).toEqual({ nums: [50], skipped: ["$1,200"] });
    expect(parseNumbers("RM1,200.00 1,350 2,000")).toMatchObject({ nums: [1350, 2000], skipped: ["RM1,200.00"] });
  });
});

describe("columnNumbers", () => {
  it("reads one value to a cell, and lists the cells it leaves out", () => {
    expect(columnNumbers(["1,200", "980", "", " 12% ", "−3", "n/a", "$40"])).toEqual({ numbers: ["1200", "980", "12", "-3"], left: ["n/a", "$40"] });
    expect(columnNumbers(["120,300", "250,100"]).numbers).toEqual(["120300", "250100"]);
  });

  it("leaves commas alone in a column written with decimal commas", () => {
    expect(columnNumbers(["1,5", "1,250", "3"])).toEqual({ numbers: ["3"], left: ["1,5", "1,250"] });
  });
});

describe("the t distribution", () => {
  it("matches the usual tables", () => {
    expect(tQuantile(0.975, 23)).toBeCloseTo(2.068658, 5);
    expect(tQuantile(0.975, 1)).toBeCloseTo(12.7062, 3);
    expect(tQuantile(0.995, 10)).toBeCloseTo(3.169273, 5);
    expect(tQuantile(0.95, 1000)).toBeCloseTo(1.646379, 4);
    expect(tQuantile(0.025, 23)).toBeCloseTo(-2.068658, 5);
    expect(tCdf(0, 5)).toBe(0.5);
    expect(2 * (1 - tCdf(2, 8))).toBeCloseTo(0.08052, 4);
  });
});

describe("summarise", () => {
  it("works out the same figures as a spreadsheet", () => {
    const s = summarise([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])!;
    expect(s.mean).toBe(5.5);
    expect(s.median).toBe(5.5);
    expect(s.q1).toBe(3.25);
    expect(s.q3).toBe(7.75);
    expect(s.sd).toBeCloseTo(3.02765, 4); // STDEV.S
    expect(summarise([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], { population: true })!.sd).toBeCloseTo(2.87228, 4); // STDEV.P
    expect(s.ci[0]).toBeCloseTo(5.5 - 2.262157 * (3.02765 / Math.sqrt(10)), 4);
    expect(s.modes).toEqual([]);
    expect(s.outliers).toEqual([]);
  });

  it("finds unusual values, modes and skew", () => {
    const s = summarise([1, 2, 2, 3, 3, 4, 40])!;
    expect(s.outliers).toEqual([40]);
    expect(s.modes).toEqual([2, 3]);
    expect(summarise([1, 2, 3, 10])!.skew).toBeCloseTo(1.7636, 3); // SKEW
    expect(summarise([5])).toBeNull();
  });

  it("uses the inclusive method for quartiles", () => {
    expect(quantile([1, 2, 3, 4], 0.25)).toBe(1.75);
  });

  it("bins a histogram that holds every value", () => {
    const bins = histogram([1, 2, 2, 3, 9, 10]);
    expect(bins.reduce((a, b) => a + b.count, 0)).toBe(6);
    expect(bins[0].from).toBe(1);
    expect(bins.at(-1)!.to).toBe(10);
    expect(histogram([4, 4])).toEqual([{ from: 4, to: 4, count: 2 }]);
  });
});

describe("compare", () => {
  it("runs Welch's t test for two separate groups", () => {
    const c = compare([1, 2, 3, 4, 5], [3, 4, 5, 6, 7])!;
    expect(c.diff).toBe(2);
    expect(c.t).toBeCloseTo(2, 10);
    expect(c.df).toBeCloseTo(8, 10);
    expect(c.p).toBeCloseTo(0.08052, 4);
    expect(c.d).toBeCloseTo(1.2649, 3);
    expect(effectWord(c.d)).toBe("large");
  });

  it("runs a paired t test for the same people measured twice", () => {
    const c = compare([10, 12, 14], [11, 14, 17], { paired: true })!;
    expect(c.diff).toBe(2);
    expect(c.t).toBeCloseTo(3.4641, 3);
    expect(c.p).toBeCloseTo(0.0742, 3);
    expect(compare([1, 2], [1, 2, 3], { paired: true })).toBeNull();
  });
});
