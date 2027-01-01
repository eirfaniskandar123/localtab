import { pageMetadata } from "@/lib/seo";
import { FolderPage } from "@/components/folder/FolderPage";

export const metadata = pageMetadata({
  title: "Free Excel tools online, plus CSV and JSON",
  description: "Combine, split, compare and clean Excel files for free, turn a PDF into a spreadsheet, and convert CSV and JSON. Every tool runs in your browser, so your data stays private.",
  path: "/data-tools",
  image: "section-data",
});

export default function Page() {
  return <FolderPage id="data" />;
}
