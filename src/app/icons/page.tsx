import { IconsHome } from "@/components/icons/IconsHome";
import { RecentTracker } from "@/components/tool/RecentTracker";
import { JsonLd } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";
import { getTool } from "@/tools/registry";

export const metadata = toolMetadata("icons");

export default function Page() {
  return (
    <>
      <IconsHome />
      <JsonLd tool={getTool("icons")!} />
      <RecentTracker slug="icons" />
    </>
  );
}
