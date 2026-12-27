import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ART } from "@/components/folder/art";
import { Ground } from "@/components/folder/Ground";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { getTool } from "@/tools/registry";
import { sectionOfHref } from "@/tools/sections";
import { AtHand } from "../page/AtHand";
import { ToolHelp } from "../page/ToolHelp";
import { ToolRail } from "../page/ToolRail";
import { ANSWER, type Design, DESIGNS, type Kind, KINDS, TRY } from "./kinds";
import "@/components/folder/folder-page.css";
import "./ideas.css";

/** A tool page in one of the designs. The tool itself is the same in all of them. */
export function ToolIdea({ design, slug, children }: { design: Design; slug: string; children: ReactNode }) {
  const tool = getTool(slug)!;
  const kind = (Object.keys(DESIGNS) as Kind[]).find((k) => DESIGNS[k].some(([id]) => id === design))!;
  const section = sectionOfHref(`/${slug}`)!;
  const answer = ANSWER[slug];
  const side = (
    <div className="ti-side">
      <Link href={section.href} className="ti-back">
        <ArrowLeft aria-hidden="true" />
        {section.title}
      </Link>
      <div className="ti-head">
        <h1>{tool.name}</h1>
        <p>{tool.short}</p>
      </div>
    </div>
  );
  const work = <AtHand className="ti-work">{children}</AtHand>;

  return (
    <>
      <nav aria-label="Designs to compare" className="ti-switch">
        <span>
          <Link href="/tool-ideas">All</Link>
          {(Object.keys(KINDS) as Kind[]).map((k) => (
            <Link key={k} href={k === "file" ? "/compress-image" : `/tool-ideas/${DESIGNS[k][0][0]}/${TRY[k][0][0]}`} aria-current={k === kind ? "page" : undefined}>
              {KINDS[k].name}
            </Link>
          ))}
        </span>
        <span>
          {DESIGNS[kind].map(([id, label]) => (
            <Link key={id} href={`/tool-ideas/${id}/${slug}`} aria-current={id === design ? "page" : undefined}>
              {label}
            </Link>
          ))}
          <Link href={`/${slug}`}>Now</Link>
        </span>
        <span>
          {TRY[kind].map(([id, label]) => (
            <Link key={id} href={`/tool-ideas/${design}/${id}`} aria-current={id === slug ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </span>
      </nav>
      <div className="ti-page">
        <HomeBar />
        <main id="main" className="fp tr" style={shadesOf(section.id) as CSSProperties}>
          <ToolRail tool={tool}>
            <div className={`fp-top ti ti-${design} ti-is-${kind}`} data-answer={answer?.at}>
              <Ground id={section.id} />
              <div className="ti-cols">
                {side}
                {kind === "type" ? (
                  <>
                    <b className="ti-label ti-label-in">{answer.input}</b>
                    <i className="ti-fold" aria-hidden="true" />
                    <b className="ti-label ti-label-out">{answer.label}</b>
                    {work}
                  </>
                ) : kind === "steps" ? (
                  work
                ) : (
                  <div className="ti-stage">
                    <div className="ti-frame" aria-hidden="true">
                      <div className="fp-art fp-play">{ART[slug]}</div>
                    </div>
                    <div className="ti-front">{work}</div>
                  </div>
                )}
              </div>
            </div>
            <ToolHelp tool={tool} />
          </ToolRail>
        </main>
        <HomeFooter />
      </div>
    </>
  );
}
