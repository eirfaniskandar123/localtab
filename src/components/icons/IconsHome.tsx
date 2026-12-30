import Link from "next/link";
import type { CSSProperties } from "react";
import { Rule } from "@/components/bootstrap/Rule";
import { wallIcons } from "@/components/bootstrap/data";
import { Ground } from "@/components/folder/Ground";
import { GuideLinks } from "@/components/guides/GuideLinks";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { rich } from "@/components/rich-text";
import { Ad } from "@/components/site/Ad";
import { PHOSPHOR_LIBRARY } from "@/lib/icons/phosphor-meta";
import { builtInIcons } from "@/lib/ui-theme/component-files";
import { getTool } from "@/tools/registry";
import { IconsApp } from "./IconsApp";
import "@/components/folder/folder-page.css";
import "@/components/bootstrap/bootstrap-page.css";
import "@/components/components-page/components-page.css";
import "./icons-page.css";

const NEXT = [
  ["/icon-refactor", "Icon Refactor", "Turn one picture into favicons and app icons in every size."],
  ["/components/icon", "The icon component", "All its options, with examples in Blade and HTML."],
  ["/theme-builder", "Theme Builder", "Make a ui.css with your own colours, font and corners."],
] as const;

/** The Icons page: the library and the icon maker on one sheet of hairlines, then how to use them. */
export function IconsHome() {
  const tool = getTool("icons")!;
  return (
    <>
      <HomeBar plus />
      <main id="main" className="fp bp cp ic" style={shadesOf("bootstrap") as CSSProperties}>
        <div className="fp-top bp-top cp-top">
          <Ground id="bootstrap" />
          <h1>Icons</h1>
          <p className="bp-lead">
            {PHOSPHOR_LIBRARY.count.toLocaleString("en")} icons in six weights, free for any project. Copy one into your page, or put the ones you use in one small file.
          </p>
        </div>

        <IconsApp builtIn={builtInIcons()} sample={wallIcons().find((i) => i.name === "heart")!.inner} />

        <section className="bp-part" aria-labelledby="how-to">
          <Rule />
          <div className="bp-part-head">
            <h2 id="how-to">How it works</h2>
          </div>
          <ol className="ic-how">
            {tool.howTo!.map((s) => (
              <li key={s}>
                <span>{rich(s)}</span>
              </li>
            ))}
          </ol>
        </section>
        <div className="bp-end">
          <Rule />
          <section aria-labelledby="about">
            <h2 id="about">About the icons</h2>
            {tool.details!.map((p) => (
              <p key={p}>{rich(p)}</p>
            ))}
            <h2 id="next">Go on with</h2>
            <GuideLinks slug="icons" />
            <ul className="ic-next">
              {NEXT.map(([href, name, text]) => (
                <li key={href}>
                  <Link href={href}>
                    <b>{name}</b>
                    <span>{text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="questions">
            <h2 id="questions">Common questions</h2>
            <dl>
              {tool.faq!.map(({ q, a }) => (
                <div key={q}>
                  <dt>{q}</dt>
                  <dd>{rich(a)}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <Ad />
      </main>
      <HomeFooter />
    </>
  );
}
