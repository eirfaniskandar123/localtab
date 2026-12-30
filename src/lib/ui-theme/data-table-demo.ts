/** The preview of the data table's Orders example: the HTML people copy, or the same table while it waits or has nothing. */
import { LOOK, ordersHtml, type TableLook } from "./components/data-table";

/** What the Show control draws: the orders, the wait for them, or a shop with none yet. */
export type Show = "rows" | "loading" | "empty";

const bar = (width: string) => `<span class="ui-skeleton" style="width: ${width}; display: inline-block"></span>`;
const loadingRow = [
  "<tr>",
  `<td class="ui-cell-check"><label class="ui-check"><input type="checkbox" disabled data-ui-select><span class="visually-hidden">Loading</span></label></td>`,
  `<td>${bar("3rem")}</td>`,
  `<td data-label="Customer">${bar("9rem")}</td>`,
  `<td data-label="Date">${bar("5rem")}</td>`,
  `<td data-label="Status">${bar("3.5rem")}</td>`,
  `<td data-label="Payment">${bar("3rem")}</td>`,
  `<td data-label="Total" class="ui-num">${bar("4.5rem")}</td>`,
  `<td class="ui-cell-actions">${bar("1.25rem")}</td>`,
  "</tr>",
].join("");

export function demoHtml(look: TableLook = LOOK, show: Show = "rows"): string {
  if (show === "rows") return ordersHtml(undefined, look);
  if (show === "empty") return ordersHtml(['<tr><td colspan="8" class="ui-table-empty">No orders yet.</td></tr>'], look);
  // Nothing to search or count yet, so ui.js leaves it alone.
  return ordersHtml(Array.from({ length: 5 }, () => loadingRow), look)
    .replace('data-ui-dt="client"', "data-ui-dt")
    .replace("<tbody>", '<tbody aria-busy="true">')
    .replace(/<p class="ui-dt-info">[^<]*<\/p>/, '<p class="ui-dt-info">Loading orders…</p>');
}
