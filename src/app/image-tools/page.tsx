import { pageMetadata } from "@/lib/seo";
import { FolderPage } from "@/components/folder/FolderPage";

export const metadata = pageMetadata({
  title: "Image tools",
  description: "Compress, resize, convert and edit photos for free. Every tool runs in your browser, so nothing is uploaded.",
  path: "/image-tools",
  image: "section-image",
});

export default function Page() {
  return <FolderPage id="image" />;
}
