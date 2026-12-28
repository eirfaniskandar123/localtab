import { WordToText } from "@/components/tool/word/WordToText";
import { ToolPage } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";

export const metadata = toolMetadata("word-to-text");

export default function Page() {
  return (
    <ToolPage slug="word-to-text">
      <WordToText />
    </ToolPage>
  );
}
