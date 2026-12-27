import { ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";
import { ART } from "@/components/folder/art";
import { type FolderId, folderView } from "@/components/folder/folders";
import { getTool, type ToolDef } from "@/tools/registry";
import { inSentence, sectionOfHref } from "@/tools/sections";
import { AllTools } from "./AllTools";
import "./lists.css";

/** Ways to show the other tools beside an open one. Only until one is chosen. */
export const LISTS = [
  ["close", "1 Close ones"],
  ["title", "2 Title opens the list"],
  ["groups", "3 Folded groups"],
  ["faded", "4 Faded names"],
] as const;
export type ListId = (typeof LISTS)[number][0];

export function ToolList({ id, tool }: { id: ListId; tool: ToolDef }) {
  const section = sectionOfHref(`/${tool.slug}`)!;
  const view = folderView(section.id as FolderId);
  // Names only: the pictures stay on the server.
  const columns = view.columns.map((c) => c.map((g) => ({ name: g.name, tools: g.tools.map(({ slug, name }) => ({ slug, name })) })));
  const groups = columns.flat();
  const tools = groups.flatMap((g) => g.tools);
  const all = (className: string, children: React.ReactNode, heading?: boolean) => (
    <AllTools title={section.title} columns={columns} current={tool.slug} className={className} heading={heading}>
      {children}
    </AllTools>
  );
  const allButton = all("tl-all", `All ${tools.length} ${inSentence(section)}`);

  const back = (
    <Link href={section.href} className="tf-back">
      <ArrowLeft aria-hidden="true" />
      {section.title}
    </Link>
  );
  const line = <p>{tool.short}</p>;
  const head = (
    <div className="tf-head">
      <h1>{tool.name}</h1>
      {line}
    </div>
  );

  if (id === "title") {
    return (
      <div className="tf-side">
        {back}
        <div className="tf-head">
          {all("tl-title", tool.name, true)}
          {line}
        </div>
      </div>
    );
  }

  if (id === "faded") {
    const at = tools.findIndex((t) => t.slug === tool.slug);
    const beside = (steps: number[]) => (
      <ul>
        {steps.map((n) => {
          const t = tools[(at + n + tools.length) % tools.length];
          return (
            <li key={t.slug} data-far={Math.abs(n)}>
              <Link href={`/${t.slug}`}>{t.name}</Link>
            </li>
          );
        })}
      </ul>
    );
    return (
      <div className="tf-side">
        {back}
        <nav aria-label="Tools before and after this one" className="tl-faded">
          {beside([-2, -1])}
          {head}
          {beside([1, 2, 3])}
        </nav>
        {allButton}
      </div>
    );
  }

  if (id === "groups") {
    return (
      <div className="tf-side">
        {back}
        {head}
        <nav aria-label={section.title} className="tl-groups">
          {groups.map((g) => (
            <details key={g.name} name="tl-groups" open={g.tools.some((t) => t.slug === tool.slug)}>
              <summary>
                {g.name}
                <span>{g.tools.length}</span>
                <Plus aria-hidden="true" />
              </summary>
              <ul data-many={g.tools.length > 6 || undefined}>
                {g.tools.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/${t.slug}`} aria-current={t.slug === tool.slug ? "page" : undefined}>
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </nav>
        {allButton}
      </div>
    );
  }

  // Its own suggestions first, then its neighbours.
  const own = groups.find((g) => g.tools.some((t) => t.slug === tool.slug))!;
  const close = [...new Set([...(tool.next ?? []), ...own.tools.map((t) => t.slug)])]
    .filter((s) => s !== tool.slug && ART[s])
    .map(getTool)
    .filter((t): t is ToolDef => t?.status === "live")
    .slice(0, 4);
  return (
    <div className="tf-side">
      {back}
      {head}
      <nav aria-labelledby="tl-close" className="tl-close">
        <h2 id="tl-close">Useful next</h2>
        <ul>
          {close.map((t) => (
            <li key={t.slug}>
              <Link href={`/${t.slug}`}>
                <span className="fp-art" aria-hidden="true">
                  {ART[t.slug]}
                </span>
                <span>
                  <b>{t.name}</b>
                  {t.short}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {allButton}
    </div>
  );
}
