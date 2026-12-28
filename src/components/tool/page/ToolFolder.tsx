import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ART } from "@/components/folder/art";
import { Ground } from "@/components/folder/Ground";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { cn } from "@/lib/utils";
import type { ToolDef } from "@/tools/registry";
import { sectionOfHref } from "@/tools/sections";
import { AtHand } from "./AtHand";
import { STEP_TOOLS, TYPING_TOOLS, WORK_TOOLS } from "./folder-tools";
import { ToolHelp } from "./ToolHelp";
import { ToolRail } from "./ToolRail";
import "@/components/folder/folder-page.css";
import "./tool-folder.css";
import "./tool-answer.css";
import "./tool-work.css";
import "./tool-steps.css";

/**
 * The page of a tool, with the section's tools at the edge. A tool that starts with a file has a folder that takes it with a click
 * or a drop anywhere on it, and makes room for the tool then. A tool you type in has its answer in the folder.
 * A tool with a big work area has its title on top once there is something to work on. A tool with steps always has.
 */
export function ToolFolder({ tool, children }: { tool: ToolDef; children: ReactNode }) {
  const section = sectionOfHref(`/${tool.slug}`)!;
  const typing = TYPING_TOOLS.includes(tool.slug);
  const steps = STEP_TOOLS.includes(tool.slug);
  // Icon Refactor brings its own main part.
  const Main = tool.slug === "icon-refactor" ? "div" : "main";
  return (
    <>
      <HomeBar />
      <Main id="main" className="fp tr" style={shadesOf(section.id) as CSSProperties}>
        <ToolRail tool={tool}>
          <div className="fp-top">
            <Ground id={section.id} />
            <div className={cn("tf-cols", typing && "tt", WORK_TOOLS.includes(tool.slug) && "tw", steps && "ts")}>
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
              {typing ? (
                <AtHand className="tf-tool tt-tool">{children}</AtHand>
              ) : steps ? (
                <AtHand className={cn("tf-tool ts-tool", Main === "div" && "ts-own")}>{children}</AtHand>
              ) : (
                <div className="tf-stage">
                  <div className="tf-sheet" aria-hidden="true">
                    <div className="fp-art fp-play">{ART[tool.slug]}</div>
                  </div>
                  <div className="tf-front">
                    <AtHand className="tf-tool">{children}</AtHand>
                  </div>
                </div>
              )}
            </div>
          </div>
          <ToolHelp tool={tool} />
        </ToolRail>
      </Main>
      <HomeFooter />
    </>
  );
}
