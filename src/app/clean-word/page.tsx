import { CleanWord } from "@/components/tool/word/CleanWord";
import { ToolPage } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";

export const metadata = toolMetadata("clean-word");

export default function Page() {
  return (
    <ToolPage slug="clean-word">
      <CleanWord />
    </ToolPage>
  );
}
