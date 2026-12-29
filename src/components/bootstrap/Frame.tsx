"use client";

import { useMemo } from "react";
import { BootstrapFrame } from "@/components/ui-library/BootstrapFrame";
import { wireDataTable } from "@/components/ui-library/dataTableDemo";
import { LOOK } from "@/lib/ui-theme/components/data-table";
import { demoHtml } from "@/lib/ui-theme/data-table-demo";
import { DEFAULT_THEME, previewCss, STARTER_THEMES } from "@/lib/ui-theme/library";

const made = new Map<string, string>();
/** A look's ui.css, made once. */
function cssOf(id: string) {
  let css = made.get(id);
  if (!css) {
    const theme = STARTER_THEMES.find((t) => t.id === id) ?? DEFAULT_THEME;
    made.set(id, (css = previewCss({ ...theme.settings, datatables: false })));
  }
  return css;
}

export interface FrameProps {
  title: string;
  /** The page's HTML, or the working data table. */
  html: string | { table: "cards" | "columns" };
  look: string;
  dark: boolean;
  /** More CSS for this frame, such as its ground. */
  css: string;
  fit: boolean;
  minHeight: number;
  onDraw: (d: Document) => void;
}

/** A real Bootstrap page with the look's ui.css. It brings the library's code, so LiveFrame loads it after the page. */
export default function Frame({ title, html, look, dark, css, fit, minHeight, onDraw }: FrameProps) {
  const table = typeof html === "object" ? html.table : null;
  const body = useMemo(() => (table ? demoHtml({ ...LOOK, mobile: table }) : (html as string)), [html, table]);
  const wire = (d: Document) => {
    if (table) wireDataTable(d);
    onDraw(d);
  };
  return <BootstrapFrame title={title} body={body} themeCss={cssOf(look) + css} mode={dark ? "dark" : "light"} fit={fit} minHeight={minHeight} wire={wire} />;
}
