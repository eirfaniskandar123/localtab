import { CompareWord } from "@/components/tool/word/CompareWord";
import { ToolPage } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";

export const metadata = toolMetadata("compare-word");

export default function Page() {
  return (
    <ToolPage slug="compare-word">
      <CompareWord />
    </ToolPage>
  );
}
