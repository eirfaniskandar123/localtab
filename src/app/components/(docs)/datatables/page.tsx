import type { Metadata } from "next";
import { DataTablesPage } from "@/components/components-page/doc/DataTablesPage";
import { ogImage } from "@/lib/seo";

const title = "DataTables in your Bootstrap theme, without changing your code";
const description = "Give DataTables (the jQuery plugin, 1.x and 2.x, with Bootstrap 5 and Responsive) your theme's look with ui.css and one class: search, pages, sorting arrows and phone rows.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/components/datatables" },
  openGraph: { title, description, url: "/components/datatables", images: [ogImage("theme-builder", "Using DataTables · LocalTab components")] },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return <DataTablesPage />;
}
