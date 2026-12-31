import Link from "next/link";
import { Fragment } from "react";
import { UI_COMPONENTS } from "@/lib/ui-theme/components";
import { UI_JS } from "@/lib/ui-theme/ui-script-text";
import { UTILITY_PAGES } from "@/lib/ui-theme/utility-pages";
import { type Release, RELEASES, UI_RELEASE, UI_VERSION } from "@/lib/ui-theme/versions";
import { Code } from "./Code";
import { DocsPage } from "./DocsPage";
import { GET_STARTED } from "./InstallPage";
import { MyCss, YouAreHere } from "./MyCss";
import { Part } from "./parts";

const HEADER = `/*! ui.css · My shop · version ${UI_RELEASE} · made with LocalTab Theme Builder
 *  @settings {"v":1,"name":"My shop", … } */
:root {
  --ui-version: ${UI_VERSION};
  …
}`;

const UI_JS_LINE = `<script src="{{ asset('js/ui.js') }}" defer></script>`;

const NAMES: Record<string, string> = {
  "/theme-builder": "Theme Builder",
  "/icons": "Icons",
  "/components/datatables": "Using DataTables",
  "/components/utilities": "Utilities",
  ...Object.fromEntries(UTILITY_PAGES.map((p) => [`/components/utilities/${p.slug}`, p.title])),
  ...Object.fromEntries(UI_COMPONENTS.map((c) => [`/components/${c.id}`, c.name])),
};
/** The page a change is about, after its text. Changes in a row about one page name it once, at the last of them. */
function To({ items, at }: { items: Release["items"]; at: number }) {
  const { href } = items[at];
  if (!href || href === items[at + 1]?.href) return null;
  return <Link href={href}>{NAMES[href.split("#")[0]]}</Link>;
}

/** "2.5.0" → "v2-5-0", for links to a version. */
const anchor = (version: string) => `v${version.replace(/\./g, "-")}`;
const minor = (version: string) => version.split(".").slice(0, 2).join(".");
/** One name for 2.17.2, 2.17.1 and 2.17.0, at the first of them. The list beside the page stays short enough to see all of it. */
const MINORS = RELEASES.filter((r, i) => !i || minor(r.version) !== minor(RELEASES[i - 1].version));

export function WhatsNewPage() {
  return (
    <DocsPage
      current="whats-new"
      group="Get started"
      title="What's new"
      lead="A new version of ui.css adds components or fixes something. Replace your old file, and your pages keep working: nothing is removed or renamed."
      stage={<MyCss />}
      news={false}
      places={[
        { id: "newest", name: "The newest version" },
        { id: "versions", name: "Every version", under: MINORS.map((r) => ({ id: anchor(r.version), name: minor(r.version) })) },
        { id: "bootstrap-only", name: "Bootstrap only" },
        { id: "ui-js", name: "ui.js, the script" },
        { id: "version", name: "How a ui.css says its version" },
      ]}
      before={GET_STARTED.datatables}
    >
      <Part id="versions" title="Every version">
        <ol className="cx-versions">
          {RELEASES.map((r, i) => (
            <Fragment key={r.version}>
              <YouAreHere level={r.level} above={RELEASES[i - 1]?.level} />
              <li data-big={r.version.endsWith(".0") ? "" : undefined}>
                <section id={anchor(r.version)} aria-labelledby={`${anchor(r.version)}-h`}>
                  <p>
                    <b>{r.version}</b> {r.date}
                  </p>
                  <h3 id={`${anchor(r.version)}-h`}>{r.title}</h3>
                  <ul>
                    {r.items.map((it, at) => (
                      <li key={it.text}>
                        {it.isNew && <em>New</em>}
                        {it.text} <To items={r.items} at={at} />
                      </li>
                    ))}
                  </ul>
                </section>
              </li>
            </Fragment>
          ))}
        </ol>
      </Part>
      <Part id="bootstrap-only" title="Bootstrap only" text="Since December 2026 the components are made for Bootstrap only. The Tailwind version of ui.css is gone, and so is its download link.">
        <p className="cx-lead">
          Already have a Tailwind ui.css? Open it in <Link href="/theme-builder">Theme Builder</Link>&apos;s first step and download it again. Your colours, font and corners stay the same, and you get the Bootstrap file.
        </p>
      </Part>
      <Part id="ui-js" title="ui.js, the script" text={`One small file (${Math.round(UI_JS.length / 1024)} KB) for select menus, colour fields, date and time pickers, charts and data tables. It is the same for every theme.`}>
        <Code name={<span className="cx-name">Your layout, next to ui.css</span>} code={UI_JS_LINE} copy="Copy the ui.js line" />
        <ul className="cx-facts">
          <li>
            <b>Where to get it</b> <a href="/ui.js" download="ui.js">Download ui.js</a>, or follow the steps in <Link href="/components/install">Add ui.css</Link>. They also show how to paste it into one page.
          </li>
          <li>
            <b>Content you add later</b> With Livewire or fetch, call <code>uiEnhance(element)</code> after it. Charts redraw by themselves when their table changes.
          </li>
          <li>
            <b>Pages with the script pasted in</b> They keep working. Since 2.2 the Blade files leave the script out, so add ui.js once. Having both is fine.
          </li>
        </ul>
      </Part>
      <Part id="version" title="How a ui.css says its version" text={`In its first line, as three numbers: ${UI_RELEASE}.`}>
        <Code name={<span className="cx-name">public/css/ui.css</span>} code={HEADER} copy="Copy the example header" />
        <ul className="cx-facts">
          <li>
            <b>The first number</b> Goes up only when the design changes and your pages need changes too.
          </li>
          <li>
            <b>The second number</b> Goes up when components or classes are added.
          </li>
          <li>
            <b>The third number</b> Goes up for fixes.
          </li>
          <li>
            <b>--ui-version</b> One whole number for scripts to compare: {UI_VERSION} for {UI_RELEASE}. It goes up by one whenever the first or the second number does.
          </li>
          <li>
            <b>Older files</b> Files from before December 2026 said “version 1” to “version 6”. Those are 2.0 to 2.5 and keep working. A ui.css with no version at all is 2.0.
          </li>
          <li>
            <b>To update</b> Choose <a href="#newest">Use my ui.css</a> at the top of this page. Your settings are inside the file, so the new one looks the same.
          </li>
        </ul>
      </Part>
    </DocsPage>
  );
}
