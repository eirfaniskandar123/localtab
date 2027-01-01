import type { Metadata } from "next";
import { ComponentsHome } from "@/components/components-page/ComponentsHome";
import { RecentTracker } from "@/components/tool/RecentTracker";
import { MovedSections } from "@/components/components-page/MovedSections";
import { ogImage } from "@/lib/seo";
import { UI_COMPONENTS } from "@/lib/ui-theme/components";

const title = "Bootstrap components for Laravel, to copy and paste";
const description = `${UI_COMPONENTS.length} components for Laravel and Bootstrap: Blade components and plain HTML, with many styles, sizes and colours. Add one ui.css file, then copy what you need. Your existing pages don't change.`;

/** For shared links, without the total: a chat keeps the words it showed first. */
const shared = "Blade components and plain HTML for Laravel and Bootstrap. Add one ui.css file, then copy what you need.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/components" },
  openGraph: { title, description: shared, url: "/components", images: [ogImage("components", "Components · LocalTab")] },
  twitter: { card: "summary_large_image", title, description: shared },
};

export default function Page() {
  return (
    <>
      <MovedSections />
      <ComponentsHome />
      <RecentTracker slug="components" />
    </>
  );
}
