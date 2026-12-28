import { PdfToWord } from "@/components/tool/word/PdfToWord";
import { ToolPage } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";

export const metadata = toolMetadata("pdf-to-word");

export default function Page() {
  return (
    <ToolPage slug="pdf-to-word">
      <PdfToWord />
    </ToolPage>
  );
}
