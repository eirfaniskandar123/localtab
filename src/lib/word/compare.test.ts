import { describe, expect, it } from "vitest";
import { changeList, compareLines, countChanges, type Line } from "./compare";

const text = (...l: string[]): Line[] => l.map((t) => ({ text: t, place: "text" }));
const seen = (a: Line[], b: Line[], caps = true) => compareLines(a, b, caps).map((r) => `${r.t}: ${r.t === "changed" ? r.words!.merged.map((p) => (p.t === "=" ? p.s : `${p.t}${p.s}${p.t}`)).join("") : (r.b ?? r.a)!.text}`);

describe("comparing two Word files", () => {
  it("puts a changed paragraph beside its old version when others are new around it", () => {
    const a = text("1 Terms", "The buyer pays within 30 days of the invoice.", "Goods stay with the seller until paid.");
    const b = text("1 Terms", "Prices are in ringgit and leave out tax.", "The buyer pays within 14 days of the invoice.", "Goods stay with the seller until paid.");
    expect(seen(a, b)).toEqual(["same: 1 Terms", "new: Prices are in ringgit and leave out tax.", "changed: The buyer pays within -30-+14+ days of the invoice.", "same: Goods stay with the seller until paid."]);
  });
  it("keeps two different paragraphs apart, but a short line in one spot is an edit", () => {
    expect(seen(text("Delivery takes two weeks by sea."), text("Our office moved to Penang last year."))).toEqual(["gone: Delivery takes two weeks by sea.", "new: Our office moved to Penang last year."]);
    expect(seen(text("12 May 2026"), text("3 June 2027"))).toHaveLength(1);
  });
  it("marks a changed amount whole", () => {
    expect(seen(text("The tenant pays RM 1,800.50 a month."), text("The tenant pays RM 1,950.50 a month."))).toEqual(["changed: The tenant pays RM -1,800.50-+1,950.50+ a month."]);
  });
  it("finds a paragraph that moved", () => {
    const [x, y, z] = ["This clause is about the law that counts.", "This part is about how to end the deal.", "And one more thing about notices by email."];
    const rows = compareLines(text(x, y, z), text(y, z, x), true);
    expect(rows.map((r) => r.t)).toEqual(["from", "same", "same", "to"]);
    expect(countChanges(rows)).toEqual({ changed: 0, new: 0, gone: 0, moved: 1, all: 1 });
  });
  it("leaves out page numbers in a contents list, quote marks and extra spaces", () => {
    const toc = (t: string): Line => ({ text: t, place: "text", toc: true });
    expect(seen([toc("Scope\t4"), ...text("The “buyer”  pays")], [toc("Scope\t7"), ...text('The "buyer" pays')])).toEqual(["same: Scope\t7", 'same: The "buyer" pays']);
    // Anywhere else, a number after a tab counts.
    expect(seen(text("Total\t1800"), text("Total\t1950"))).toEqual(["changed: Total\t-1800-+1950+"]);
    expect(seen(text("SCOPE of work"), text("Scope of work"), false)).toEqual(["same: Scope of work"]);
    expect(seen(text("SCOPE of work"), text("Scope of work"))[0]).toMatch(/^changed/);
  });
  it("writes the changes as text, under their headings", () => {
    const h: Line = { text: "Payment", place: "text", level: 1 };
    const rows = compareLines([h, ...text("Pay in 30 days please.")], [h, ...text("Pay in 14 days please.", "Late payers get a reminder first.")], true);
    expect(changeList(rows, ["a.docx", "b.docx"])).toBe("Changes from a.docx to b.docx\n\nPayment\nChanged: Pay in [-30-][+14+] days please.\n\nNew: Late payers get a reminder first.");
  });
});
