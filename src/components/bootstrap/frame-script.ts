/** What the examples need besides CSS: ui.js, Bootstrap's own menus, and the working data table. LiveFrame loads it after the page. */
import { wireDataTable } from "@/components/ui-library/dataTableDemo";
import { wireBootstrap } from "@/components/ui-library/previewInteractions";
import { LOOK } from "@/lib/ui-theme/components/data-table";
import { demoHtml } from "@/lib/ui-theme/data-table-demo";
import { uiEnhance } from "@/lib/ui-theme/ui-script";

const wired = new WeakSet<Document>();

/** Starts an example. `table` puts the data table in first. */
export function start(d: Document, table: boolean) {
  if (table && !d.getElementById("orders")) d.body.innerHTML = demoHtml({ ...LOOK, mobile: "columns" }).replace(/ (?:onclick="[^"]*"|data-ui-autosubmit)/g, "");
  uiEnhance(d);
  if (table) wireDataTable(d);
  if (!wired.has(d)) wireBootstrap(d);
  wired.add(d);
}
