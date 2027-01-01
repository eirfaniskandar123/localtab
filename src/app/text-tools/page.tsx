import { pageMetadata } from "@/lib/seo";
import { FolderPage } from "@/components/folder/FolderPage";

export const metadata = pageMetadata({
  title: "Text & code tools",
  description: "Count words, change case, make passwords and format JSON for free. Every tool runs in your browser, so your text stays private.",
  path: "/text-tools",
  image: "section-text",
});

export default function Page() {
  return <FolderPage id="text" />;
}
