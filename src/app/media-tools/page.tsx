import { pageMetadata } from "@/lib/seo";
import { FolderPage } from "@/components/folder/FolderPage";

export const metadata = pageMetadata({
  title: "Media tools: trim, compress and convert video and audio",
  description: "Trim, compress and speed up videos, add subtitles or a logo, make them vertical, and turn sound into MP3, for free. Every tool runs in your browser, so your recordings stay on your device.",
  path: "/media-tools",
  image: "section-media",
});

export default function Page() {
  return <FolderPage id="media" />;
}
