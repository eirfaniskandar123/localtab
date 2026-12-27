import type { Metadata } from "next";
import { ThumbnailMaker } from "@/components/tool/creator/ThumbnailMaker";
import { MatchData } from "@/components/tool/data/match/MatchData";
import { AnnotateScreenshot } from "@/components/tool/docs/AnnotateScreenshot";
import { type Design, DESIGNS, type Kind, TRY } from "@/components/tool/ideas/kinds";
import { ToolIdea } from "@/components/tool/ideas/ToolIdea";
import { CleanUpSheet } from "@/components/tool/office/CleanUpSheet";
import { MarkdownEditor } from "@/components/tool/text/MarkdownEditor";

/** For the preview only, until they are chosen: tool pages in a few designs, with tools that work. The others have theirs (page/ToolFolder.tsx). */
export const metadata: Metadata = { title: "Tool pages, designs to compare", robots: { index: false, follow: false } };
export const dynamicParams = false;
export const generateStaticParams = () => (Object.keys(DESIGNS) as Kind[]).filter((k) => k === "work" || k === "steps").flatMap((k) => DESIGNS[k].flatMap(([design]) => TRY[k].map(([tool]) => ({ design, tool }))));

const TOOL = {
  "annotate-screenshot": <AnnotateScreenshot />,
  "thumbnail-maker": <ThumbnailMaker />,
  "clean-up-sheet": <CleanUpSheet />,
  "markdown-editor": <MarkdownEditor />,
  "match-data": <MatchData />,
};

export default async function Page({ params }: { params: Promise<{ design: Design; tool: keyof typeof TOOL }> }) {
  const { design, tool } = await params;
  return (
    <ToolIdea design={design} slug={tool}>
      {TOOL[tool]}
    </ToolIdea>
  );
}
