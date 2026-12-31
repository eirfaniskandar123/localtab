import type { CSSProperties } from "react";
import { Ground } from "@/components/folder/Ground";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { IconsApp } from "@/components/icons/IconsApp";
import { ToolHelp } from "@/components/tool/page/ToolHelp";
import { RecentTracker } from "@/components/tool/RecentTracker";
import { JsonLd } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";
import { builtInIcons } from "@/lib/ui-theme/component-files";
import { getTool } from "@/tools/registry";
import "@/components/folder/folder-page.css";
import "@/components/theme-builder/theme-builder.css";
import "@/components/colours/colours.css";
import "@/components/icons/icons.css";

export const metadata = toolMetadata("icons");

const NEXT: [string, string, string][] = [
  ["/icon-refactor", "Icon Refactor", "Turn one icon into favicons and app icons in every size."],
  ["/components/icon", "Icon component", "Set the size, colour and gap of an icon next to text."],
  ["/theme-builder", "Theme Builder", "Choose the colours your icons and buttons take."],
];

export default function Page() {
  const tool = getTool("icons")!;
  return (
    <>
      <HomeBar plus />
      <main id="main" className="fp cl ic" style={shadesOf("bootstrap") as CSSProperties}>
        <div className="fp-top cl-top">
          <Ground id="bootstrap" />
          <IconsApp builtIn={builtInIcons()} />
        </div>
        <ToolHelp tool={tool} next={{ title: "Use your icons", links: NEXT }} />
      </main>
      <HomeFooter />
      <JsonLd tool={tool} />
      <RecentTracker slug={tool.slug} />
    </>
  );
}
