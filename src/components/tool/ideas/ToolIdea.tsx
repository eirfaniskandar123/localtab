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
import { type Design, DESIGNS, type Kind, KINDS, TRY } from "./kinds";
import "@/components/folder/folder-page.css";
import "../page/tool-folder.css";
import "./ideas.css";
import "./work.css";

/** A tool page in one of the designs. The tool itself is the same in all of them. */
export function ToolIdea({ design, slug, children }: { design: Design; slug: string; children: ReactNode }) {
  const tool = getTool(slug)!;
  const kind = (Object.keys(DESIGNS) as Kind[]).find((k) => DESIGNS[k].some(([id]) => id === design))!;
  const section = sectionOfHref(`/${slug}`)!;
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

  return (
    <>
      <nav aria-label="Designs to compare" className="ti-switch">
        <span>
          <Link href="/tool-ideas">All</Link>
          {(Object.keys(KINDS) as Kind[]).map((k) => (
            <Link key={k} href={k === "file" || k === "type" ? `/${TRY[k][0][0]}` : `/tool-ideas/${DESIGNS[k][0][0]}/${TRY[k][0][0]}`} aria-current={k === kind ? "page" : undefined}>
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
            {kind === "work" ? (
              <div className="fp-top">
                <Ground id={section.id} />
                {/* Without a file it is the page of a file tool (page/ToolFolder.tsx). */}
                <div className={`tf-cols tw tw-${design}`}>
                  <div className="tf-side">
                    <Link href={section.href} className="tf-back">
                      <ArrowLeft aria-hidden="true" />
                      {section.title}
                    </Link>
                    <div className="tf-head">
                      <h1>{tool.name}</h1>
                      <p>{tool.short}</p>
                    </div>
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
            ) : (
              <div className={`fp-top ti ti-${design} ti-is-${kind}`}>
                <Ground id={section.id} />
                <div className="ti-cols">
                  {side}
                  <AtHand className="ti-work">{children}</AtHand>
                </div>
              </div>
            )}
            <ToolHelp tool={tool} />
          </ToolRail>
        </main>
        <HomeFooter />
      </div>
    </>
  );
}
