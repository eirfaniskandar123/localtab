import { describe, expect, it } from "vitest";
import { ORDER_MENU, askBlade, askHtml, menuBlade, menuHtml, popUpBlade, popUpHtml } from "./actions";

describe("the code of the playgrounds that open", () => {
  it("leaves out of the Blade what the component does by itself", () => {
    expect(menuBlade({ label: "Actions", variant: "outline", color: "secondary", size: "md", lines: ORDER_MENU })).toMatch(/^<x-ui\.dropdown label="Actions">\n/);
    expect(popUpBlade({ inside: "form" })).toContain('<x-ui.modal id="edit-address" title="Delivery address">');
    expect(askBlade({})).toContain('title="Delete order #1042?">');
  });

  it("writes the same choice in both", () => {
    const menu = { label: "Actions", variant: "soft", color: "danger", size: "lg", align: "end", lines: ORDER_MENU } as const;
    expect(menuBlade(menu)).toContain('label="Actions" variant="soft" color="danger" size="lg" align="end"');
    expect(menuHtml(menu)).toContain('class="ui-btn-caret ui-btn ui-btn-soft ui-btn-danger ui-btn-lg"');
    expect(menuHtml(menu)).toContain('class="dropdown-menu dropdown-menu-end ui-menu"');
    // Only the arrow turns, so the ⋯ button doesn't get its class.
    expect(menuHtml({ ...menu, iconOnly: true })).not.toContain("ui-btn-caret");
    expect(popUpBlade({ inside: "message", size: "xl" })).toContain('size="xl"');
    expect(popUpHtml({ inside: "message", size: "xl" })).toContain('class="modal-dialog modal-dialog-centered modal-xl"');
    expect(popUpHtml({ inside: "message" })).not.toContain("modal-footer");
    expect(askBlade({ size: "sm", iconOnly: true })).toContain('size="sm" icon-only>');
    expect(askHtml({ size: "sm", iconOnly: true })).toContain("ui-btn-sm ui-btn-icon");
  });

  it("points each button at its own pop-up", () => {
    for (const html of [popUpHtml({ inside: "form" }), popUpHtml({ inside: "message" }), askHtml({})]) expect(html).toContain(`id="${html.match(/data-bs-target="#([^"]+)"/)![1]}"`);
  });
});
