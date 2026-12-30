import { describe, expect, it } from "vitest";
import { componentFiles } from "./component-files";
import { UI_COMPONENTS } from "./components";
import { cleanFolder, folderPath, inFolder } from "./folder";

describe("the components' folder", () => {
  it("cleans what people type", () => {
    expect(["UI", " my kit ", "admin/ui/", "resources/views/components/pt", "resources\\views\\components\\shop", "a//b", "../x", ""].map(cleanFolder)).toEqual(["ui", "my-kit", "admin/ui", "pt", "shop", "a/b", "x", ""]);
  });
  it("changes tags and paths together", () => {
    const code = '{{-- resources/views/components/ui/button.blade.php --}}\n<x-ui.button class="ui-btn"><x-ui.icon name="x" /></x-ui.button>';
    expect(inFolder(code, "ui")).toBe(code);
    expect(inFolder(code, "admin/kit")).toBe('{{-- resources/views/components/admin/kit/button.blade.php --}}\n<x-admin.kit.button class="ui-btn"><x-admin.kit.icon name="x" /></x-admin.kit.button>');
    expect(inFolder(code, "")).toBe('{{-- resources/views/components/button.blade.php --}}\n<x-button class="ui-btn"><x-icon name="x" /></x-button>');
    expect(folderPath("")).toBe("resources/views/components");
  });
  it("leaves no tag of the library's own folder in any file or example", () => {
    for (const c of UI_COMPONENTS) for (const code of [...componentFiles(c).flatMap((f) => [f.path, f.code]), ...c.examples.map((e) => e.blade), c.usage ?? "", c.basic?.code ?? ""]) expect(inFolder(code, "shop"), c.id).not.toMatch(/x-ui\.|components\/ui\b/);
  });
});
