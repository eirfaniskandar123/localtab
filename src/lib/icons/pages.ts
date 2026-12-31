/** Page numbers to show, in at most `slots` places. A 0 is a gap. The first and last page are always there. */
export function pageNumbers(page: number, total: number, slots: 5 | 7): number[] {
  const run = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (total <= slots) return run(1, total);
  const edge = slots - 2;
  if (page <= edge - (slots - 5) / 2) return [...run(1, edge), 0, total];
  if (page > total - edge + (slots - 5) / 2) return [1, 0, ...run(total - edge + 1, total)];
  const side = (slots - 5) / 2;
  return [1, 0, ...run(page - side, page + side), 0, total];
}

/** Icons on a page: about `target`, in full rows. */
export const perPage = (columns: number, target: number) => columns * Math.max(1, Math.round(target / columns));
