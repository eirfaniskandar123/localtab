import Link from "next/link";
import type { ReactNode } from "react";
import { PAGE_DRAWINGS } from "@/lib/ui-theme/overview";
import { DEFAULT_UI } from "@/lib/ui-theme/settings";
import { UTILITY_PAGES, type UtilityPage as Page, utilityHref } from "@/lib/ui-theme/utility-pages";
import { UTILITY_TRY } from "@/lib/ui-theme/utility-tries";
import { UI_VERSION } from "@/lib/ui-theme/versions";
import { DocsPage } from "./DocsPage";
import { type Neighbour, Part } from "./parts";
import { LeftOut, Look, NotIn, OldLinks, UtilityLead, UtilityParts } from "./UtilityParts";
import { UtilityStage } from "./UtilityStage";
import { topicOf } from "./utility-topics";

const beside = (p?: Page): Neighbour | undefined => p && { href: utilityHref(p.slug), name: p.title, drawing: PAGE_DRAWINGS[p.slug] };
const OVERVIEW: Neighbour = { href: "/components/utilities", name: "Utilities", drawing: PAGE_DRAWINGS.utilities };

/** The page of one kind of utilities: what to try, its examples, and the list of its classes. */
export function UtilityPage({ slug, guide, guideToc }: { slug: string; guide: ReactNode; guideToc: [string, string][] }) {
  const i = UTILITY_PAGES.findIndex((p) => p.slug === slug);
  const page = UTILITY_PAGES[i];
  const canTry = slug in UTILITY_TRY;
  return (
    <DocsPage
      current={`utilities/${slug}`}
      group={<Link href={OVERVIEW.href}>Utilities</Link>}
      title={page.title}
      isNew={page.since === UI_VERSION}
      lead={<UtilityLead slug={slug} />}
      adds={{ what: "the classes on this page", since: page.since }}
      stage={
        <>
          <LeftOut group={page.group} />
          {canTry ? <UtilityStage slug={slug} name={page.title.toLowerCase()} /> : <Look />}
        </>
      }
      places={[...(canTry ? [{ id: "playground", name: "Try it" }] : []), ...topicOf(slug, DEFAULT_UI).parts.map((p) => ({ id: p.id, name: p.title })), ...guideToc.map(([id, name]) => ({ id, name }))]}
      before={beside(UTILITY_PAGES[i - 1]) ?? OVERVIEW}
      after={beside(UTILITY_PAGES[i + 1])}
      besideLabel="More utilities"
    >
      <UtilityParts slug={slug} />
      <div className="cx-guide">{guide}</div>
    </DocsPage>
  );
}

/** The overview: a drawing for each kind, on one sheet, as on the Components page. */
export function UtilitiesPage() {
  return (
    <DocsPage
      current="utilities"
      group="Utilities"
      title="Utilities"
      lead={
        <>
          Small classes for the styling Bootstrap doesn&apos;t have. Every name starts with <code>ui-</code>, so they never clash with Bootstrap. They read your theme, your own colours included.
        </>
      }
      stage={
        <section id="pages" className="cx-sheet cx-card" aria-label="The utilities">
          <OldLinks />
          <ul>
            {UTILITY_PAGES.map((p) => (
              <li key={p.slug}>
                <Link href={utilityHref(p.slug)} className="group">
                  <span className="pt-draw">
                    <svg viewBox="0 0 160 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PAGE_DRAWINGS[p.slug] }} />
                  </span>
                  <span>
                    <b>
                      {p.title} {p.since === UI_VERSION && <em>New</em>}
                    </b>
                    <span>{p.lede}</span>
                    <code>{p.sample}</code>
                    <NotIn group={p.group} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      }
      places={[
        { id: "pages", name: "The utilities" },
        { id: "builder", name: "Choose what’s in your file" },
      ]}
      after={beside(UTILITY_PAGES[0])}
      besideLabel="More utilities"
    >
      <Part
        id="builder"
        title="Choose what’s in your file"
        text={
          <>
            The utilities are in the default ui.css. In <Link href="/theme-builder">Theme Builder</Link>&apos;s Export step you choose which groups go in your own, and see how much each adds. Servers usually send ui.css compressed, at about a fifth of its size.
          </>
        }
      />
    </DocsPage>
  );
}
