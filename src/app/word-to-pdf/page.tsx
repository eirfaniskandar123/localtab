import { WordToPdf } from "@/components/tool/word/WordToPdf";
import { ToolPage } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";

export const metadata = toolMetadata("word-to-pdf");

export default function Page() {
  return (
    <ToolPage slug="word-to-pdf">
      <WordToPdf />
    </ToolPage>
  );
}
