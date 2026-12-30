import { describe, expect, it } from "vitest";
import { exampleCss } from "./library";
import { DEFAULT_UI } from "./settings";

describe("the look of Theme Builder's small examples", () => {
  const css = exampleCss(DEFAULT_UI);
  it("is for a shadow root: its variables are on the host, not on the page", () => {
    expect(css).not.toContain(":root");
    expect(css).toContain(":host");
  });
  it("has the parts the examples use, and every state as a class", () => {
    for (const part of [".ui-btn", ".ui-card", ".ui-input", ".ui-badge", ".ui-alert", ".ui-btn.is-hover"]) expect(css).toContain(part);
  });
  it("is small, because it is made again on every change", () => {
    expect(css.length).toBeLessThan(120_000);
    // Bootstrap's own classes are only for its own frame.
    expect(exampleCss({ ...DEFAULT_UI, bootstrap: true })).toBe(css);
  });
});
