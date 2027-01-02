import type { Table } from "./csv";

export interface CleanOptions {
  trim: boolean;
  dropEmpty: boolean;
  dedupe: boolean;
  /** Keep rows with this text in any shown column, ignoring case. */
  search: string;
  sort: { col: number; dir: 1 | -1 } | null;
  /** Columns to keep, by index. */
  keep: number[];
}

export interface Cleaned extends Table {
  trimmed: number;
  empties: number;
  dupes: number;
  hidden: number;
}

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

// The collator reads each run of digits by itself, so it misses minus signs and decimals.
const POINT = /^[-+]?((\d{1,3}(,\d{3})+|\d+)(\.\d*)?|\.\d+)([eE][-+]?\d+)?%?$/;
const COMMA = /^[-+]?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?%?$/;
const THOUSANDS = /^[-+]?[1-9]\d{0,2}(,\d{3})+(\.\d*)?%?$/;
const plain = (s: string) => s.trim().replace("−", "-");

/** A cell as a number, or NaN for words. With `comma`, "1.234,5" is read as European Excel writes it. */
function valueOf(s: string, comma: boolean): number {
  const t = plain(s).replace(/%$/, "");
  if (comma && COMMA.test(t)) return Number(t.replace(/\./g, "").replace(",", "."));
  return POINT.test(t) ? Number(t.replace(/,/g, "")) : NaN;
}

/** One cell such as "1,25", which can only be a decimal, says how the whole column is written. */
const decimalComma = (cells: readonly string[]) =>
  cells.some((c) => {
    const t = plain(c);
    return t.includes(",") && COMMA.test(t) && !THOUSANDS.test(t);
  });

/**
 * A column's cells as plain numbers, one value to a cell: "1,200" is 1200. Blank cells don't count, and anything else
 * is listed as left out. `byRow` keeps every row's place, with "" where it has no number.
 */
export function columnNumbers(cells: readonly string[]): { numbers: string[]; left: string[]; byRow: string[] } {
  const comma = decimalComma(cells);
  const left: string[] = [];
  const byRow = cells.map((cell) => {
    const t = plain(cell);
    if (!t) return "";
    if (POINT.test(t) && !(comma && t.includes(","))) return t.replace(/,/g, "").replace(/%$/, "");
    left.push(cell.trim());
    return "";
  });
  return { numbers: byRow.filter(Boolean), left, byRow };
}

/** Numbers by value, then words, then empty cells, which stay last in both directions. */
function sortRows(rows: string[][], col: number, dir: 1 | -1): string[][] {
  const comma = decimalComma(rows.map((r) => r[col] ?? ""));
  return rows
    .map((row) => ({ row, text: row[col] ?? "", n: valueOf(row[col] ?? "", comma) }))
    .sort((a, b) => {
      if (a.text === "" || b.text === "") return a.text === b.text ? 0 : a.text === "" ? 1 : -1;
      const words = Number(Number.isNaN(a.n)) - Number(Number.isNaN(b.n));
      // Equal values fall back to the text, which also tells very long IDs apart.
      return (words || (a.n - b.n || 0) || collator.compare(a.text, b.text)) * dir;
    })
    .map((x) => x.row);
}

/** Tidies a table in a fixed order: trim, drop empty rows, drop repeats, search, sort, then pick columns. */
export function cleanTable(t: Table, o: CleanOptions): Cleaned {
  let rows = t.rows;
  let trimmed = 0;
  if (o.trim)
    rows = rows.map((r) =>
      r.map((c) => {
        const s = c.trim().replace(/\s{2,}/g, " ");
        if (s !== c) trimmed++;
        return s;
      }),
    );
  const before = rows.length;
  if (o.dropEmpty) rows = rows.filter((r) => r.some((c) => c.trim() !== ""));
  const empties = before - rows.length;
  let dupes = 0;
  if (o.dedupe) {
    const seen = new Set<string>();
    rows = rows.filter((r) => {
      const key = JSON.stringify(r);
      if (seen.has(key)) return (dupes++, false);
      seen.add(key);
      return true;
    });
  }
  const q = o.search.trim().toLowerCase();
  const beforeSearch = rows.length;
  if (q) rows = rows.filter((r) => o.keep.some((i) => (r[i] ?? "").toLowerCase().includes(q)));
  if (o.sort) rows = sortRows(rows, o.sort.col, o.sort.dir);
  return {
    headers: o.keep.map((i) => t.headers[i]),
    rows: rows.map((r) => o.keep.map((i) => r[i] ?? "")),
    trimmed,
    empties,
    dupes,
    hidden: beforeSearch - rows.length,
  };
}
