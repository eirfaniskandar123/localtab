import type { UiComponent } from "@/lib/ui-theme/components";

/** The examples to list. The data table's first one is the part to try it in, at the top of its page. */
export const examplesOf = (c: UiComponent) => c.examples.filter((e) => e.demo !== "table");
