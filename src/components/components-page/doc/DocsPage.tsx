import Link from "next/link";
import type { ReactNode } from "react";
import { Ground } from "@/components/folder/Ground";
import { type Place, OnThisPage } from "@/components/tool/page/OnThisPage";
import { Sidebar } from "@/components/ui-library/Nav";
import { UI_VERSION, versionName } from "@/lib/ui-theme/versions";
import { LibraryProvider } from "./library";
import { News } from "./News";
import { Beside, type Neighbour } from "./parts";
import { Notes } from "./ShowIn";
import "@/components/folder/folder-page.css";
import "./component-page.css";
import "./docs-page.css";

/** A page about ui.css itself, in the look of the page of a component. Its opening is its own: what there is to try or to check. */
export function DocsPage({
  current,
  group,
  title,
  isNew,
  lead,
  adds,
  stage,
  places,
  news = true,
  before,
  after,
  besideLabel,
  children,
}: {
  /** Its id in the list at the left. */
  current: string;
  /** Where it is, after "Components /". */
  group: ReactNode;
  title: string;
  isNew?: boolean;
  lead: ReactNode;
  /** What a ui.css needs for this page, and the version that added it. */
  adds?: { what: string; since: number };
  /** What the page opens with, across its whole width. */
  stage?: ReactNode;
  places: Place[];
  /** The newest version, below "On this page". */
  news?: boolean;
  before?: Neighbour;
  after?: Neighbour;
  besideLabel?: string;
  children: ReactNode;
}) {
  return (
    <LibraryProvider>
      <div className="cx">
        <Sidebar current={current} />
        <main>
          <div className="cx-top">
            <p>
              <Link href="/components">Components</Link> / {group}
            </p>
            <h1>
              {title}
              {isNew && <em>New in {versionName(UI_VERSION)}</em>}
            </h1>
            <p>{lead}</p>
          </div>
          <Notes name={title} what={adds?.what} since={adds?.since ?? 1} />
          {stage}
          <div className="cx-body" data-first={stage ? undefined : ""}>
            <div className="cx-read">{children}</div>
            <div className="cx-side">
              <OnThisPage places={places} />
              {news && <News />}
            </div>
          </div>
          <Beside before={before} after={after} label={besideLabel} />
        </main>
        <div className="cx-ground">
          <Ground id="bootstrap" />
        </div>
      </div>
    </LibraryProvider>
  );
}
