import { WordPictures } from "@/components/tool/word/WordPictures";
import { ToolPage } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";

export const metadata = toolMetadata("pictures-from-word");

export default function Page() {
  return (
    <ToolPage slug="pictures-from-word">
      <WordPictures />
    </ToolPage>
  );
}
