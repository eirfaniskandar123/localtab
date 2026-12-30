import type { CSSProperties } from "react";
import { Ground } from "@/components/folder/Ground";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { ThemeBuilder } from "@/components/theme-builder/ThemeBuilder";
import { JsonLd } from "@/components/tool/ToolPage";
import { ToolHelp } from "@/components/tool/page/ToolHelp";
import { RecentTracker } from "@/components/tool/RecentTracker";
import { toolMetadata } from "@/lib/seo";
import { getTool } from "@/tools/registry";
import "@/components/folder/folder-page.css";
import "@/components/theme-builder/theme-builder.css";

export const metadata = toolMetadata("theme-builder");

const NEXT: [string, string, string][] = [
  ["/components", "Components", "Copy buttons, forms, tables and charts. They show in your theme."],
  ["/components/install", "Add ui.css to your project", "Where the file goes in Laravel or a plain HTML page."],
  ["/icons", "Icons", "Find an icon and copy it, or make one file with the icons you use."],
];

export default function Page() {
  const tool = getTool("theme-builder")!;
  return (
    <>
      <HomeBar plus />
      <main id="main" className="fp tb" style={shadesOf("bootstrap") as CSSProperties}>
        <div className="fp-top tb-top">
          <Ground id="bootstrap" />
          <ThemeBuilder />
        </div>
        <ToolHelp tool={tool} next={{ title: "Use your theme", links: NEXT }} />
      </main>
      <HomeFooter />
      <JsonLd tool={tool} />
      <RecentTracker slug={tool.slug} />
    </>
  );
}
