import { pageMetadata } from "@/lib/seo";
import { AllTools } from "@/components/all-tools/AllTools";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";

export const metadata = pageMetadata({
  title: "All tools",
  description: "Every LocalTab tool in one list, for images, PDFs, video, data, text and code. All free, and your files never leave your device.",
  path: "/tools",
});

export default function ToolsPage() {
  return (
    <>
      <HomeBar />
      <AllTools />
      <HomeFooter />
    </>
  );
}
