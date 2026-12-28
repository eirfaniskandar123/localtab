import IconRefactorApp from "@/components/icon-refactor/IconRefactorApp";
import { ToolPage } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";

export const metadata = toolMetadata("icon-refactor");

export default function Page() {
  return (
    <ToolPage slug="icon-refactor">
      <IconRefactorApp />
    </ToolPage>
  );
}
