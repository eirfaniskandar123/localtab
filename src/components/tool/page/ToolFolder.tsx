import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ART } from "@/components/folder/art";
import { type FolderId, folderView } from "@/components/folder/folders";
import { Ground } from "@/components/folder/Ground";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { guideHref, guidesFor } from "@/guides/list";
import { GUIDES } from "@/tools/guides";
import { getTool, type ToolDef } from "@/tools/registry";
import { inSentence, sectionOfHref } from "@/tools/sections";
import { GuideParts, partId } from "../ToolGuide";
import { AtHand, Here } from "./AtHand";
import { type ListId, sectionList } from "./lists/SectionList";
import { OnThisPage, type Place } from "./OnThisPage";
import "@/components/folder/folder-page.css";
import "./tool-folder.css";

/**
 * The page of a tool that starts with a file: the names of its section's tools, and a folder that takes the file with a
 * click or a drop anywhere on it. With a file in, the folder makes room for the tool. The help below it has a list of its
 * parts that follows the reader.
 */
export function ToolFolder({ tool, list, children }: { tool: ToolDef; /** Another list of tools (lists/, until one is chosen) */ list?: ListId; children: ReactNode }) {
  const { slug } = tool;
  const design = list && sectionList(list, tool);
  const section = sectionOfHref(`/${slug}`)!;
  const { columns } = folderView(section.id as FolderId);
  const groups = columns.flat();
  const count = groups.reduce((n, g) => n + g.tools.length, 0);
  const own = groups.find((g) => g.tools.some((t) => t.slug === slug))!;

  const parts = GUIDES[slug];
  const guides = guidesFor(slug);
  // Its own suggestions first, then its neighbours.
  const others = [...new Set([...(tool.next ?? []), ...own.tools.map((t) => t.slug)])]
    .filter((s) => s !== slug && ART[s])
    .map(getTool)
    .filter((t): t is ToolDef => t?.status === "live")
    .slice(0, 4);
  const places: Place[] = [
    tool.howTo && { id: "how-to", name: "How to use it" },
    tool.details && { id: "about", name: `About ${tool.name}` },
    parts && { id: "good-to-know", name: "Good to know", under: parts.map((p) => ({ id: partId(p.h), name: p.h })) },
    guides.length > 0 && { id: "guides", name: guides.length > 1 ? "Guides" : "Guide" },
    tool.faq && { id: "questions", name: "Questions" },
    { id: "other-tools", name: "Other tools" },
  ].filter((p) => !!p);
  const nameOf = (id: string) => places.find((p) => p.id === id)!.name;

  return (
    <>
      <HomeBar />
      <main id="main" className="fp tf" data-list={list} style={shadesOf(section.id) as CSSProperties}>
        <div className="fp-top">
          <Ground id={section.id} />
          <div className="tf-cols">
            <div className="tf-side">
              {design?.top}
              {design?.back ?? (
                <Link href={section.href} className="tf-back">
                  <ArrowLeft aria-hidden="true" />
                  {section.title}
                </Link>
              )}
              <div className="tf-head">
                <h1>{tool.name}</h1>
                <p>{tool.short}</p>
              </div>
              {!design && <nav aria-label={section.title} className="tf-names">
                <Here />
                {columns.map((column) => (
                  <div key={column[0].name}>
                    {column.map((g) => (
                      <section key={g.name} data-own={g === own || undefined}>
                        <h2>{g.name}</h2>
                        <ul>
                          {g.tools.map((t) => (
                            <li key={t.slug}>
                              <Link href={`/${t.slug}`} aria-current={t.slug === slug ? "page" : undefined}>
                                {t.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                ))}
                <Link href={section.href} className="tf-all">
                  All {count} {inSentence(section)}
                </Link>
              </nav>}
            </div>
            <div className="tf-stage">
              <div className="tf-sheet" aria-hidden="true">
                <div className="fp-art fp-play">{ART[slug]}</div>
              </div>
              <div className="tf-front">
                <AtHand className="tf-tool">{children}</AtHand>
              </div>
            </div>
          </div>
        </div>

        {design?.under}

        <div className="tf-help">
          <OnThisPage places={places} />
          <div className="tf-read">
            {tool.howTo && (
              <section>
                <h2 id="how-to">{nameOf("how-to")}</h2>
                <ol className="tf-steps">
                  {tool.howTo.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </section>
            )}
            {tool.details && (
              <section>
                <h2 id="about">{nameOf("about")}</h2>
                {tool.details.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </section>
            )}
            {parts && (
              <section>
                <h2 id="good-to-know">{nameOf("good-to-know")}</h2>
                <GuideParts parts={parts} under />
              </section>
            )}
            {guides.length > 0 && (
              <section>
                <h2 id="guides">{nameOf("guides")}</h2>
                <div className="fp-list">
                  {guides.map((g) => (
                    <Link key={g.slug} href={guideHref(g)}>
                      <div>
                        {g.title}
                        <span>{g.line}</span>
                      </div>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </section>
            )}
            {tool.faq && (
              <section>
                <h2 id="questions">{nameOf("questions")}</h2>
                <div className="fp-list">
                  {tool.faq.map((f, i) => (
                    <details key={f.q} open={i === 0}>
                      <summary>
                        {f.q}
                        <Plus aria-hidden="true" />
                      </summary>
                      <p>{f.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}
            <section>
              <h2 id="other-tools">{nameOf("other-tools")}</h2>
              <ul className="tf-others">
                {others.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/${t.slug}`}>
                      <span className="fp-art" aria-hidden="true">
                        {ART[t.slug]}
                      </span>
                      <b>{t.name}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </main>
      <HomeFooter />
    </>
  );
}
