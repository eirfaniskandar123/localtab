import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { type FolderId, folderView } from "@/components/folder/folders";
import { getTool, type ToolDef } from "@/tools/registry";
import { sectionOfHref } from "@/tools/sections";
import { Centre } from "./Centre";
import "./lists.css";

/** Ways to show all of the section's tools beside an open one. Only until one is chosen. */
export const LISTS = [
  ["squares", "1 Squares"],
  ["line", "2 Marked line"],
  ["strip", "3 Picture strip"],
] as const;
export type ListId = (typeof LISTS)[number][0];

export function ToolList({ id, tool }: { id: ListId; tool: ToolDef }) {
  const section = sectionOfHref(`/${tool.slug}`)!;
  const tools = folderView(section.id as FolderId)
    .columns.flat()
    .flatMap((g) => g.tools);
  return (
    <div className="tf-side">
      <Link href={section.href} className="tf-back">
        <ArrowLeft aria-hidden="true" />
        {section.title}
      </Link>
      <div className="tf-head">
        <h1>{tool.name}</h1>
        <p>{tool.short}</p>
      </div>
      <nav aria-label={section.title} className={`tl tl-${id}`}>
        {/* How wide the open tool is in the four columns of a phone: never one square alone in the last row. */}
        <ul style={{ "--wide": (tools.length + 3) % 4 === 1 ? 3 : 2 } as CSSProperties}>
          <Centre />
          {tools.map((t) => {
            const Icon = getTool(t.slug)?.icon;
            return (
              <li key={t.slug}>
                <Link href={`/${t.slug}`} aria-current={t.slug === tool.slug ? "page" : undefined}>
                  {id === "squares" && Icon && <Icon aria-hidden="true" />}
                  {id === "strip" && (
                    <span className="fp-art" aria-hidden="true">
                      {t.art}
                    </span>
                  )}
                  <span className="tl-name">{t.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
