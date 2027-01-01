import { pageMetadata } from "@/lib/seo";
import { FolderPage } from "@/components/folder/FolderPage";

export const metadata = pageMetadata({
  title: "PDF tools",
  description: "Merge, compress and convert PDFs for free. Every tool runs in your browser, so your documents are never uploaded.",
  path: "/pdf-tools",
  image: "section-pdf",
});

export default function Page() {
  return <FolderPage id="pdf" />;
}
