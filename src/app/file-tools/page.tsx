import { pageMetadata } from "@/lib/seo";
import { FolderPage } from "@/components/folder/FolderPage";

export const metadata = pageMetadata({
  title: "File tools: ZIP, checksums and encryption",
  description: "Zip and unzip files, check a download's checksum and lock files with a password, for free. Every tool runs in your browser, so your files stay private.",
  path: "/file-tools",
  image: "section-file",
});

export default function Page() {
  return <FolderPage id="file" />;
}
