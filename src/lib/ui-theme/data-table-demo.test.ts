import { describe, expect, it } from "vitest";
import { DATA_TABLE, LOOK, ordersCode, pageNumbers } from "./components/data-table";
import { demoHtml } from "./data-table-demo";

describe("the data table's working example", () => {
  it("previews exactly the HTML people copy", () => {
    expect(demoHtml()).toBe(DATA_TABLE.examples[0].html);
  });

  it("shows page numbers with gaps, like Laravel", () => {
    expect(pageNumbers(1, 24)).toEqual([1, 2, 3, "…", 24]);
    expect(pageNumbers(12, 24)).toEqual([1, "…", 11, 12, 13, "…", 24]);
    expect(pageNumbers(3, 3)).toEqual([1, 2, 3]);
  });

  it("leaves the skeletons of a table that is loading alone, and lists nothing when there is nothing", () => {
    expect(demoHtml(LOOK, "loading")).toContain("ui-skeleton");
    expect(demoHtml(LOOK, "loading")).not.toContain('data-ui-dt="client"');
    expect(demoHtml(LOOK, "loading")).toContain("Loading orders…");
    expect(demoHtml(LOOK, "empty")).toContain("No orders yet.");
  });

  it("changes the copied code with the layout controls", () => {
    const plain = ordersCode(LOOK);
    expect(plain.blade).toBe(DATA_TABLE.examples[0].blade);
    expect(plain.html).toBe(DATA_TABLE.examples[0].html);
    const other = ordersCode({ mobile: "columns", compact: true });
    expect(other.blade).toContain('bulk-action="/orders/bulk" mobile="columns" compact');
    expect(other.html).toContain('data-ui-mobile="columns"');
    expect(other.html).toContain("ui-table ui-table-hover ui-table-compact");
    // Fewer columns needs to know which columns matter less, in the HTML as in the Blade.
    expect(other.html).toContain('data-column="date" data-priority="2"');
    expect(other.html).toContain('data-column="status" data-priority="2"');
    expect(other.html).toContain('data-column="payment" data-priority="3"');
    expect(DATA_TABLE.source).toContain("'ui-table-compact' => $compact");
  });
});
