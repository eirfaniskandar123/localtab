import { describe, expect, it } from "vitest";
import { cleanTable, type CleanOptions } from "./clean";

const t = {
  headers: ["name", "n"],
  rows: [
    ["  Bo  Lee ", "10"],
    ["Ana", "9"],
    ["", ""],
    ["Bo Lee", "10"],
    ["cara", ""],
  ],
};
const none: CleanOptions = { trim: false, dropEmpty: false, dedupe: false, search: "", sort: null, keep: [0, 1] };

describe("cleanTable", () => {
  it("changes nothing with every option off", () => {
    expect(cleanTable(t, none).rows).toEqual(t.rows);
  });

  it("trims, drops empty rows and repeats, and counts them", () => {
    const r = cleanTable(t, { ...none, trim: true, dropEmpty: true, dedupe: true });
    expect(r.rows).toEqual([
      ["Bo Lee", "10"],
      ["Ana", "9"],
      ["cara", ""],
    ]);
    expect([r.trimmed, r.empties, r.dupes]).toEqual([1, 1, 1]);
  });

  it("sorts numbers by value and puts empty cells last", () => {
    expect(cleanTable(t, { ...none, dropEmpty: true, sort: { col: 1, dir: 1 } }).rows.map((r) => r[1])).toEqual(["9", "10", "10", ""]);
    expect(cleanTable(t, { ...none, dropEmpty: true, sort: { col: 1, dir: -1 } }).rows.map((r) => r[1])).toEqual(["10", "10", "9", ""]);
    expect(cleanTable(t, { ...none, trim: true, dropEmpty: true, sort: { col: 0, dir: 1 } }).rows.map((r) => r[0])).toEqual(["Ana", "Bo Lee", "Bo Lee", "cara"]);
  });

  const sorted = (cells: string[], dir: 1 | -1 = 1) => cleanTable({ headers: ["v"], rows: cells.map((c) => [c]) }, { ...none, sort: { col: 0, dir }, keep: [0] }).rows.map((r) => r[0]);

  it("reads signs, decimals, thousands and percent when it sorts", () => {
    expect(sorted(["-2", "5", "-10"])).toEqual(["-10", "-2", "5"]);
    expect(sorted(["−3", "-1", "+2", "0"])).toEqual(["−3", "-1", "0", "+2"]);
    expect(sorted(["1.5", "1.25", ".5"])).toEqual([".5", "1.25", "1.5"]);
    expect(sorted(["1,200", "900", "1,050.5"])).toEqual(["900", "1,050.5", "1,200"]);
    expect(sorted(["10%", "2.5%", "-1%"])).toEqual(["-1%", "2.5%", "10%"]);
    expect(sorted(["2e3", "1.5e-2", "3"])).toEqual(["1.5e-2", "3", "2e3"]);
  });

  it("reads a column with decimal commas that way", () => {
    expect(sorted(["1,5", "1,25", "-0,5"])).toEqual(["-0,5", "1,25", "1,5"]);
    expect(sorted(["1.234,50", "999,00", "1.000"])).toEqual(["999,00", "1.000", "1.234,50"]);
  });

  it("puts numbers before words, and empty cells last either way", () => {
    expect(sorted(["pear", "10", "", "-2", "Apple"])).toEqual(["-2", "10", "Apple", "pear", ""]);
    expect(sorted(["pear", "10", "", "-2", "Apple"], -1)).toEqual(["pear", "Apple", "10", "-2", ""]);
  });

  it("keeps long IDs and dates in order", () => {
    expect(sorted(["12345678901234567893", "12345678901234567891"])).toEqual(["12345678901234567891", "12345678901234567893"]);
    expect(sorted(["2026-05-02", "2026-01-27", "2025-12-31"])).toEqual(["2025-12-31", "2026-01-27", "2026-05-02"]);
    expect(sorted(["item 10", "item 9"])).toEqual(["item 9", "item 10"]);
  });

  it("searches the shown columns and keeps the chosen ones", () => {
    const r = cleanTable(t, { ...none, search: "BO", keep: [0] });
    expect(r.headers).toEqual(["name"]);
    expect(r.rows).toEqual([["  Bo  Lee "], ["Bo Lee"]]);
    expect(r.hidden).toBe(3);
    expect(cleanTable(t, { ...none, search: "10", keep: [0] }).rows).toEqual([]);
  });
});
