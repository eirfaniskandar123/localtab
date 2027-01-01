import { pageMetadata } from "@/lib/seo";
import { FolderPage } from "@/components/folder/FolderPage";

export const metadata = pageMetadata({
  title: "Research tools: statistics calculator, sample size and random groups",
  description: "Free tools for students and researchers: work out a sample size, split people into random groups, and get averages, spread, quartiles and t tests from your numbers. Everything runs in your browser.",
  path: "/research-tools",
  image: "section-research",
});

export default function Page() {
  return <FolderPage id="research" />;
}
