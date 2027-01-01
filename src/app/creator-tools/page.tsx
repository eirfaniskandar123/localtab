import { pageMetadata } from "@/lib/seo";
import { FolderPage } from "@/components/folder/FolderPage";

export const metadata = pageMetadata({
  title: "Creator tools: link cleaner, UTM builder, WhatsApp links and fancy text",
  description: "Free tools for sharing online: clean and tag links, make WhatsApp, email and calendar links, fancy text, thumbnails and carousels, plan your feed, and size pictures and video for posts. Everything runs in your browser.",
  path: "/creator-tools",
  image: "section-creator",
});

export default function Page() {
  return <FolderPage id="creator" />;
}
