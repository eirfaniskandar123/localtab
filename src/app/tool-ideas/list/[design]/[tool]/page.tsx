import type { Metadata } from "next";
import Link from "next/link";
import { MatchData } from "@/components/tool/data/match/MatchData";
import { AnnotateScreenshot } from "@/components/tool/docs/AnnotateScreenshot";
import type { Design } from "@/components/tool/ideas/kinds";
import { ToolIdea } from "@/components/tool/ideas/ToolIdea";
import { CleanUpSheet } from "@/components/tool/office/CleanUpSheet";
import { type ListId, LISTS } from "@/components/tool/page/lists/SectionList";
import { ToolFolder } from "@/components/tool/page/ToolFolder";
import { WordCounter } from "@/components/tool/text/WordCounter";
import { ToolShell } from "@/components/tool/ToolShell";
import { getTool } from "@/tools/registry";
import "@/components/tool/ideas/ideas.css";

/** For the preview only, until one is chosen: ways to show a section's tools, on every kind of tool. */
export const metadata: Metadata = { title: "Lists of tools to compare", robots: { index: false, follow: false } };
export const dynamicParams = false;
const TOOLS: Record<string, { frame?: Design; work: React.ReactNode }> = {
  "compress-image": { work: <ToolShell slug="compress-image" /> },
  "word-counter": { frame: "answer", work: <WordCounter /> },
  "annotate-screenshot": { frame: "desk", work: <AnnotateScreenshot /> },
  "clean-up-sheet": { frame: "desk", work: <CleanUpSheet /> },
  "match-data": { frame: "steps", work: <MatchData /> },
};
export const generateStaticParams = () => LISTS.flatMap(([design]) => Object.keys(TOOLS).map((tool) => ({ design, tool })));

export default async function Page({ params }: { params: Promise<{ design: ListId; tool: string }> }) {
  const { design, tool: slug } = await params;
  const { frame, work } = TOOLS[slug];
  return (
    <>
      <nav aria-label="Designs to compare" className="ti-switch">
        <span>
          {LISTS.map(([id, label]) => (
            <Link key={id} href={`/tool-ideas/list/${id}/${slug}`} aria-current={id === design ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </span>
        <span>
          {Object.keys(TOOLS).map((s) => (
            <Link key={s} href={`/tool-ideas/list/${design}/${s}`} aria-current={s === slug ? "page" : undefined}>
              {getTool(s)!.name}
            </Link>
          ))}
        </span>
      </nav>
      <div className="ti-page">
        {frame ? (
          <ToolIdea design={frame} slug={slug} list={design}>
            {work}
          </ToolIdea>
        ) : (
          <ToolFolder tool={getTool(slug)!} list={design}>
            {work}
          </ToolFolder>
        )}
      </div>
    </>
  );
}
