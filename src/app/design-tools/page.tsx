import { pageMetadata } from "@/lib/seo";
import { FolderPage } from "@/components/folder/FolderPage";

export const metadata = pageMetadata({
  title: "Design tools",
  description: "Colour palettes, CSS effects, patterns, favicons and graphics for free. Every tool runs in your browser.",
  path: "/design-tools",
  image: "section-design",
});

export default function Page() {
  return <FolderPage id="design" />;
}
