import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Ground } from "@/components/folder/Ground";
import { type Place, OnThisPage } from "@/components/tool/page/OnThisPage";
import { Sidebar } from "@/components/ui-library/Nav";
import { GROUPS, UI_COMPONENTS, type UiComponent } from "@/lib/ui-theme/components";
import { TRY } from "@/lib/ui-theme/components/tries";
import { DRAWINGS } from "@/lib/ui-theme/overview";
import { UI_VERSION, versionName } from "@/lib/ui-theme/versions";
import { ButtonStage } from "./ButtonStage";
import { ConfirmStage } from "./ConfirmStage";
import { DropdownStage } from "./DropdownStage";
import { Examples } from "./Examples";
import { examplesOf } from "./examples-of";
import { FirstLook } from "./FirstLook";
import { LibraryProvider } from "./library";
import { PanelStage } from "./PanelStage";
import { PopUpStage } from "./PopUpStage";
import { SetUp } from "./SetUp";
import { TableStage } from "./TableStage";
import { TryStage } from "./TryStage";
import { Notes } from "./ShowIn";
import "@/components/folder/folder-page.css";
import "./component-page.css";

/** The components with a part of their own to try them in, above everything else. */
const STAGES: Partial<Record<string, () => ReactNode>> = { button: ButtonStage, "data-table": TableStage, dropdown: DropdownStage, modal: PopUpStage, "confirm-delete": ConfirmStage, offcanvas: PanelStage };

function Part({ id, title, text, children }: { id: string; title: string; text?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="cx-part" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{title}</h2>
      {text && <p className="cx-lead">{text}</p>}
      {children}
    </section>
  );
}

function Beside({ c, name }: { c: UiComponent; name: "Previous" | "Next" }) {
  const Arrow = name === "Next" ? ArrowRight : ArrowLeft;
  return (
    <Link href={`/components/${c.id}`} data-way={name}>
      <span className="pt-draw">
        <svg viewBox="0 0 160 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: DRAWINGS[c.id] }} />
      </span>
      <span>
        <small>{name}</small>
        <b>{c.name}</b>
      </span>
      <Arrow aria-hidden="true" />
    </Link>
  );
}

/** The page of a component: a part to try it in, how to add it, its examples and what to know about it. */
export function ComponentPage({ c, guide, guideToc }: { c: UiComponent; guide: ReactNode; guideToc: [string, string][] }) {
  const i = UI_COMPONENTS.indexOf(c);
  const [before, after] = [UI_COMPONENTS[i - 1], UI_COMPONENTS[i + 1]];
  const Stage = STAGES[c.id];
  const stage = Stage ? <Stage /> : c.id in TRY ? <TryStage id={c.id} /> : null;
  const examples = examplesOf(c);
  const places: Place[] = [
    stage ? { id: "playground", name: "Try it" } : { id: "preview", name: "Preview" },
    { id: "setup", name: "Add it to your project" },
    ...(examples.length ? [{ id: "examples", name: "Examples", under: examples.map((e) => ({ id: e.id, name: e.title })) }] : []),
    ...guideToc.map(([id, name]) => ({ id, name })),
    { id: "options", name: "Options" },
    { id: "accessibility", name: "Accessibility" },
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
          {stage ?? <FirstLook id={c.id} />}
          <div className="cx-body">
            <div className="cx-read">
              <Part id="setup" title="Add it to your project">
                <SetUp id={c.id} />
              </Part>
              {examples.length > 0 && (
                <Part id="examples" title="Examples">
                  <Examples id={c.id} />
                </Part>
              )}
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
