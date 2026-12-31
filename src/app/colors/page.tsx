import type { CSSProperties } from "react";
import { ColourLibrary } from "@/components/colours/ColourLibrary";
import { Ground } from "@/components/folder/Ground";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { ToolHelp } from "@/components/tool/page/ToolHelp";
import { RecentTracker } from "@/components/tool/RecentTracker";
import { JsonLd } from "@/components/tool/ToolPage";
import { COLOUR_FAMILIES, GREY_FAMILIES } from "@/lib/colours/families";
import { toolMetadata } from "@/lib/seo";
import { getTool } from "@/tools/registry";
import "@/components/folder/folder-page.css";
import "@/components/theme-builder/theme-builder.css";
import "@/components/colours/colours.css";

export const metadata = toolMetadata("colors");

const NEXT: [string, string, string][] = [
  ["/theme-builder", "Theme Builder", "Make a theme from a colour you found here."],
  ["/contrast-checker", "Contrast checker", "See if people can read one colour on another."],
  ["/color-palette", "Color palette", "Get the main colours out of a photo or a logo."],
];

export default function Page() {
  const tool = getTool("colors")!;
  return (
    <>
      <HomeBar plus />
      <main id="main" className="fp cl" style={shadesOf("bootstrap") as CSSProperties}>
        <div className="fp-top cl-top">
          <Ground id="bootstrap" />
          <div className="cl-head">
            <h1>Colour library</h1>
            <p>
              <span className="cl-point">Point at a colour to see its code. Click to copy it.</span>
              <span className="cl-tap">Tap a colour to copy its code.</span>
            </p>
          </div>
          <ColourLibrary colours={COLOUR_FAMILIES} greys={GREY_FAMILIES} />
        </div>
        <ToolHelp tool={tool} next={{ title: "Use your colours", links: NEXT }} />
      </main>
      <HomeFooter />
      <JsonLd tool={tool} />
      <RecentTracker slug={tool.slug} />
    </>
  );
}
