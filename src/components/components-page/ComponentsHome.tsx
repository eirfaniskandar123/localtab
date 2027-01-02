import { Download, Sparkles, SwatchBook, Table2 } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Rule } from "@/components/bootstrap/Rule";
import { Ground } from "@/components/folder/Ground";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { Ad } from "@/components/site/Ad";
import { ToolGuide } from "@/components/tool/ToolGuide";
import { GROUPS, UI_COMPONENTS } from "@/lib/ui-theme/components";
import { DRAWINGS, SUMMARIES } from "@/lib/ui-theme/overview";
import { UTILITY_PAGES, utilityHref } from "@/lib/ui-theme/utility-pages";
import { RELEASES, UI_VERSION } from "@/lib/ui-theme/versions";
import { Finder } from "./Finder";
import "@/components/folder/folder-page.css";
import "@/components/bootstrap/bootstrap-page.css";
import "@/components/tool/page/tool-help.css";
import "./components-page.css";

const COUNT = UI_COMPONENTS.length;
const UTILITIES = { id: "utilities", label: "Utilities", count: UTILITY_PAGES.length + 1 };
const PARTS = GROUPS.map(({ id, label }) => ({ id, label, count: UI_COMPONENTS.filter((c) => c.group === id).length })).filter((g) => g.count);

const START = [
  { icon: Download, href: "/components/install", name: "Add ui.css", text: "One file, after Bootstrap. Then every component works." },
  { icon: SwatchBook, href: "/theme-builder", name: "Theme Builder", text: "Make a ui.css with your own colours, font and corners." },
  { icon: Table2, href: "/components/datatables", name: "Using DataTables", text: "Give the jQuery table plugin the look of your theme." },
  { icon: Sparkles, href: "/components/whats-new", name: "What’s new", text: `${RELEASES[0].version}: ${RELEASES[0].title.toLowerCase()}.` },
];

/** What the field looks through, in small letters without signs. */
const words = (...parts: string[]) => parts.join(" ").toLowerCase().replace(/[^a-z0-9]+/g, " ");
/** Every line counts as 1 long, so they can all be drawn at the same pace. Dashed ones keep their dashes. */
const lines = (svg: string) => svg.replace(/<(rect|circle|path)(?=[^>]*class="(?:l|f|a|af)")/g, '<$1 pathLength="1"');

function Part({ id, label, count, first, children }: { id: string; label: string; count: number; first?: boolean; children: ReactNode }) {
  return (
    <section id={id} className="bp-part cp-part" data-first={first ? "" : undefined} aria-labelledby={`${id}-h`}>
      <Rule />
      <h2 id={`${id}-h`}>
        {label} <span data-count>{count}</span>
      </h2>
      <ul className="cp-grid">{children}</ul>
    </section>
  );
}

/** The Components page: every component as a line drawing, on one sheet of cells that share their lines. */
export function ComponentsHome() {
  return (
    <>
      <HomeBar plus />
      <main id="main" className="fp bp cp" style={shadesOf("bootstrap") as CSSProperties}>
        <div className="fp-top bp-top cp-top">
          <Ground id="bootstrap" />
          <h1>Components</h1>
          <p className="bp-lead">
            {COUNT} Bootstrap components for Laravel Blade and plain HTML. Copy the code into your page, and it takes its look from one file, <code>ui.css</code>. Your existing pages don’t change.
          </p>
        </div>
        <div className="bp-part cp-start">
          <Rule />
          <ul>
            {START.map(({ icon: Icon, href, name, text }) => (
              <li key={href}>
                <Link href={href}>
                  <Icon aria-hidden="true" />
                  <b>{name}</b>
                  <span>{text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <Finder groups={[...PARTS, UTILITIES]}>
          {PARTS.map((g, i) => (
            <Part key={g.id} {...g} first={!i}>
              {UI_COMPONENTS.filter((c) => c.group === g.id).map((c) => (
                <li key={c.id} data-find={words(c.name, c.id, SUMMARIES[c.id], g.label)} data-draws="">
                  <Link href={`/components/${c.id}`} className="group cp-cell">
                    <span className="pt-draw">
                      <svg viewBox="0 0 160 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: lines(DRAWINGS[c.id]) }} />
                    </span>
                    <span className="cp-text">
                      <b>
                        {c.name} {c.since === UI_VERSION && <em>New</em>}
                      </b>
                      <span>{SUMMARIES[c.id]}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </Part>
          ))}
          <Part {...UTILITIES}>
            {UTILITY_PAGES.map((u) => (
              <li key={u.slug} data-find={words(u.title, u.lede, u.sample, "utilities classes")}>
                <Link href={utilityHref(u.slug)} className="cp-cell cp-words">
                  <span className="cp-text">
                    <b>{u.title}</b>
                    <span>{u.lede}</span>
                    <code>{u.sample.split(" · ")[0]}</code>
                  </span>
                </Link>
              </li>
            ))}
            <li data-find={words("all utilities overview classes")}>
              <Link href="/components/utilities" className="cp-cell cp-words">
                <span className="cp-text">
                  <b>All utilities</b>
                  <span>What the classes do, and how to leave some out of your file.</span>
                </span>
              </Link>
            </li>
          </Part>
        </Finder>
        <section className="bp-part cp-know" aria-labelledby="good-to-know">
          <Rule />
          <h2 id="good-to-know">Good to know</h2>
          <div className="tf-read">
            <ToolGuide slug="components" under />
          </div>
        </section>
        <div className="cp-end">
          <Rule />
          <Ad />
        </div>
      </main>
      <HomeFooter />
    </>
  );
}
