import { MergeWord } from "@/components/tool/word/MergeWord";
import { ToolPage } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";

export const metadata = toolMetadata("merge-word");

export default function Page() {
  return (
    <ToolPage slug="merge-word">
      <MergeWord />
    </ToolPage>
  );
}
