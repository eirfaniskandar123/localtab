import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { ART } from "@/components/folder/art";
import { guideHref, guidesFor } from "@/guides/list";
import { GUIDES } from "@/tools/guides";
import { getTool, type ToolDef } from "@/tools/registry";
import { liveItemsOf, sectionOfHref } from "@/tools/sections";
import { GuideParts, partId } from "../ToolGuide";
import { OnThisPage, type Place } from "./OnThisPage";
import "@/components/folder/folder-page.css";
import "./tool-help.css";

/** Four more tools: its own suggestions first, then its neighbours. */
function othersOf({ slug, next }: ToolDef) {
  const section = sectionOfHref(`/${slug}`)!;
  const live = liveItemsOf(section).map((i) => i.href);
  const own = section.groups.find((g) => g.items.some((i) => i.href === `/${slug}`))!.items.filter((i) => live.includes(i.href));
  return [...new Set([...(next ?? []), ...own.map((i) => i.href.slice(1))])]
    .filter((s) => s !== slug && ART[s])
    .map(getTool)
    .filter((t): t is ToolDef => t?.status === "live")
    .slice(0, 4);
}

/** Text with `code` in it, as it is written in the registry. */
const words = (text: string) => text.split("`").map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));

/** The help below every tool: one column to read, and at the right a list of its parts that follows the reader. */
export function ToolHelp({ tool, next }: { tool: ToolDef; /** Pages that go with it, in place of the other tools of its section. */ next?: { title: string; links: [href: string, name: string, line: string][] } }) {
  const { slug } = tool;

  const parts = GUIDES[slug];
  const guides = guidesFor(slug);
  const others = next ? [] : othersOf(tool);
  const places: Place[] = [
    tool.howTo && { id: "how-to", name: "How to use it" },
    tool.details && { id: "about", name: `About ${tool.name}` },
    parts && { id: "good-to-know", name: "Good to know", under: parts.map((p) => ({ id: partId(p.h), name: p.h })) },
    guides.length > 0 && { id: "guides", name: guides.length > 1 ? "Guides" : "Guide" },
    tool.faq && { id: "questions", name: "Questions" },
    { id: next ? "next" : "other-tools", name: next?.title ?? "Other tools" },
  ].filter((p) => !!p);
  const nameOf = (id: string) => places.find((p) => p.id === id)!.name;

  return (
    <div className="tf-help">
      <OnThisPage places={places} />
      <div className="tf-read">
        {tool.howTo && (
          <section>
            <h2 id="how-to">{nameOf("how-to")}</h2>
            <ol className="tf-steps">
              {tool.howTo.map((s) => (
                <li key={s}>{words(s)}</li>
              ))}
            </ol>
          </section>
        )}
        {tool.details && (
          <section>
            <h2 id="about">{nameOf("about")}</h2>
            {tool.details.map((p) => (
              <p key={p}>{words(p)}</p>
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
                  <p>{words(f.a)}</p>
                </details>
              ))}
            </div>
          </section>
        )}
        {next ? (
          <section>
            <h2 id="next">{next.title}</h2>
            <div className="fp-list">
              {next.links.map(([href, name, line]) => (
                <Link key={href} href={href}>
                  <div>
                    {name}
                    <span>{line}</span>
                  </div>
                  <ArrowRight aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        ) : (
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
        )}
      </div>
    </div>
  );
}
