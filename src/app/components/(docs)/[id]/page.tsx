import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComponentPage } from "@/components/components-page/doc/ComponentPage";
import { ComponentGuide, guideToc } from "@/components/site/ComponentGuide";
import { ComponentDoc } from "@/components/ui-library/ComponentDoc";
import { COMPONENT_GUIDES } from "@/lib/component-guides";
import { ogImage } from "@/lib/seo";
import { UI_COMPONENTS, componentById } from "@/lib/ui-theme/components";

export const dynamicParams = false;

export function generateStaticParams() {
  return UI_COMPONENTS.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const c = componentById(id);
  if (!c) return {};
  const title = `${c.name} component for Laravel and Bootstrap`;
  return {
    title,
    description: c.lede,
    alternates: { canonical: `/components/${c.id}` },
    openGraph: { title, description: c.lede, url: `/components/${c.id}`, images: [ogImage("theme-builder", `${c.name} · LocalTab components`)] },
    twitter: { card: "summary_large_image", title, description: c.lede },
  };
}

/** The components whose page has the new look. The rest follow one by one. */
const NEW_LOOK = ["button", "button-group", "dropdown", "dropdown-item", "modal", "confirm-delete", "data-table", "checkbox", "colour-field", "date-picker", "file", "input", "radio", "range", "search", "select", "select-menu", "switch", "textarea", "time-picker", "table-toolbar", "filter-chips", "bulk-actions", "row-check", "column-picker", "row-actions", "person", "table-footer", "line-chart", "column-chart", "bar-chart", "pie-chart", "segmented-bar", "meter-list", "sparkline", "navbar", "nav-link", "nav-group", "sidebar", "breadcrumb", "tabs", "pagination", "steps", "alert", "flash", "toast", "spinner", "skeleton", "tooltip", "accordion", "accordion-item", "avatar", "badge", "card", "details", "empty", "icon", "list-group", "progress", "stat", "table", "timeline"];

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = componentById(id);
  if (!c) notFound();
  const parts = COMPONENT_GUIDES[id] ?? [];
  if (NEW_LOOK.includes(id)) return <ComponentPage c={c} guide={<ComponentGuide parts={parts} />} guideToc={guideToc(parts)} />;
  return <ComponentDoc id={id} guide={<ComponentGuide parts={parts} />} guideToc={guideToc(parts)} />;
}
