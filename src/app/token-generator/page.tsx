import { TokenGenerator } from "@/components/tool/text/TokenGenerator";
import { ToolPage } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";

export const metadata = toolMetadata("token-generator");

export default function Page() {
  return (
    <ToolPage slug="token-generator">
      <TokenGenerator />
    </ToolPage>
  );
}
