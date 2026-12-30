import type { CSSProperties } from "react";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { IconsApp } from "@/components/icons/IconsApp";
import { ToolPage } from "@/components/tool/ToolPage";
import { toolMetadata } from "@/lib/seo";
import { builtInIcons } from "@/lib/ui-theme/component-files";

export const metadata = toolMetadata("icons");

export default function Page() {
  return (
    <>
      <HomeBar plus />
      <main id="main" className="relative flex-1 pt-[calc(60px+var(--bar-more,0px))]" style={shadesOf("bootstrap") as CSSProperties}>
        <ToolPage slug="icons" wide>
          <IconsApp builtIn={builtInIcons()} />
        </ToolPage>
      </main>
      <HomeFooter />
    </>
  );
}
