import Link from "next/link";
import type { ReactNode } from "react";
import { Ground } from "@/components/folder/Ground";
import { type Place, OnThisPage } from "@/components/tool/page/OnThisPage";
import { Sidebar } from "@/components/ui-library/Nav";
import { GROUPS, UI_COMPONENTS, type UiComponent } from "@/lib/ui-theme/components";
import { DRAWINGS } from "@/lib/ui-theme/overview";
import { UI_VERSION, versionName } from "@/lib/ui-theme/versions";
import { ButtonStage } from "./ButtonStage";
import { Examples } from "./Examples";
import { LibraryProvider } from "./library";
import { Files, SetUp } from "./SetUp";
import { LookChoice, Notes } from "./ShowIn";
import "@/components/folder/folder-page.css";
import "./component-page.css";

/** The components with a part of their own to try them in, above everything else. */
const STAGES: Partial<Record<string, () => ReactNode>> = { button: ButtonStage };

function Part({ id, title, text, children }: { id: string; title: string; text?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="cx-part" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{title}</h2>
      {text && <p className="cx-lead">{text}</p>}
      {children}
    </section>
  );
}

function Beside({ c, name }: { c: UiComponent; name: string }) {
  return (
    <Link href={`/components/${c.id}`}>
      <span className="pt-draw">
        <svg viewBox="0 0 160 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: DRAWINGS[c.id] }} />
      </span>
      <span>
        <small>{name}</small>
        <b>{c.name}</b>
      </span>
    </Link>
  );
}

/** The page of a component: a part to try it in, how to add it, its examples and what to know about it. */
export function ComponentPage({ c, guide, guideToc }: { c: UiComponent; guide: ReactNode; guideToc: [string, string][] }) {
  const i = UI_COMPONENTS.indexOf(c);
  const [before, after] = [UI_COMPONENTS[i - 1], UI_COMPONENTS[i + 1]];
  const Stage = STAGES[c.id];
  const places: Place[] = [
    ...(Stage ? [{ id: "playground", name: "Try it" }] : []),
    { id: "setup", name: "Before you start" },
    { id: "examples", name: "Examples", under: c.examples.map((e) => ({ id: e.id, name: e.title })) },
    ...guideToc.map(([id, name]) => ({ id, name })),
    { id: "options", name: "Options" },
    { id: "accessibility", name: "Accessibility" },
    { id: "files", name: "Component files" },
  ];
  return (
    <LibraryProvider>
      <div className="cx">
        <Sidebar current={c.id} />
        <main>
          <div className="cx-top">
            <p>
              <Link href="/components">Components</Link> / {GROUPS.find((g) => g.id === c.group)!.label}
            </p>
            <h1>
              {c.name}
              {c.since === UI_VERSION && <em>New in {versionName(UI_VERSION)}</em>}
            </h1>
            <p>{c.lede}</p>
          </div>
          <Notes name={c.name} since={c.since ?? 1} />
          {Stage ? (
            <Stage />
          ) : (
            <div className="cx-card">
              <LookChoice />
            </div>
          )}
          <div className="cx-body">
            <div className="cx-read">
              <Part id="setup" title="Before you start">
                <SetUp id={c.id} />
              </Part>
              <Part id="examples" title="Examples">
                <Examples id={c.id} />
              </Part>
              <div className="cx-guide">{guide}</div>
              <Part id="options" title="Options">
                <table className="cx-card cx-options">
                  <thead>
                    <tr>
                      <th scope="col">Option</th>
                      <th scope="col">Default</th>
                      <th scope="col">What it does</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.options.map(([name, start, what]) => (
                      <tr key={name}>
                        <th scope="row">
                          <code>{name}</code>
                        </th>
                        <td>{start}</td>
                        <td dangerouslySetInnerHTML={{ __html: what }} />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Part>
              <Part id="accessibility" title="Accessibility">
                <ul className="cx-facts">
                  {c.a11y.map((a) => (
                    <li key={a} dangerouslySetInnerHTML={{ __html: a }} />
                  ))}
                </ul>
              </Part>
              <Part
                id="files"
                title="Component files"
                text={
                  <>
                    Save these in <code>resources/views/components/pt</code>, then use <code>&lt;{c.tag}&gt;</code> anywhere. Plain HTML needs no files: copy the HTML from the examples.
                  </>
                }
              >
                <Files id={c.id} />
              </Part>
            </div>
            <OnThisPage places={places} />
          </div>
          <nav aria-label="Next and previous" className="cx-beside">
            {before && <Beside c={before} name="Previous" />}
            {after && <Beside c={after} name="Next" />}
          </nav>
        </main>
        <div className="cx-ground">
          <Ground id="bootstrap" />
        </div>
      </div>
    </LibraryProvider>
  );
}
