import type { Metadata } from "next";
import Link from "next/link";
import { type ListId, LISTS, ToolList } from "@/components/tool/page/lists/ToolList";
import { ToolFolder } from "@/components/tool/page/ToolFolder";
import { ToolShell } from "@/components/tool/ToolShell";
import { getTool } from "@/tools/registry";
import "@/components/tool/ideas/ideas.css";

/** For the preview only, until one is chosen: ways to show the other tools on a tool's page. */
export const metadata: Metadata = { title: "Lists of tools to compare", robots: { index: false, follow: false } };
export const dynamicParams = false;
const TOOLS = ["compress-image", "photo-filters"];
export const generateStaticParams = () => LISTS.flatMap(([design]) => TOOLS.map((tool) => ({ design, tool })));

export default async function Page({ params }: { params: Promise<{ design: ListId; tool: string }> }) {
  const { design, tool: slug } = await params;
  const tool = getTool(slug)!;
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
          {TOOLS.map((s) => (
            <Link key={s} href={`/tool-ideas/list/${design}/${s}`} aria-current={s === slug ? "page" : undefined}>
              {getTool(s)!.name}
            </Link>
          ))}
        </span>
      </nav>
      <div className="ti-page">
        <ToolFolder tool={tool} list={{ id: design, side: <ToolList id={design} tool={tool} /> }}>
          <ToolShell slug={slug} />
        </ToolFolder>
      </div>
    </>
  );
}
