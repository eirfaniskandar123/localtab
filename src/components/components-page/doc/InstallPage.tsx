import { PAGE_DRAWINGS } from "@/lib/ui-theme/overview";
import { ClassHints } from "./ClassHints";
import { Code } from "./Code";
import { DocsPage } from "./DocsPage";
import { InstallSteps } from "./InstallSteps";
import { type Neighbour, Part } from "./parts";

/** The pages about ui.css, in the order of the list at the left. */
export const GET_STARTED: Record<"install" | "datatables" | "whats-new", Neighbour> = {
  install: { href: "/components/install", name: "Add ui.css", drawing: PAGE_DRAWINGS.install },
  datatables: { href: "/components/datatables", name: "Using DataTables", drawing: PAGE_DRAWINGS.datatables },
  "whats-new": { href: "/components/whats-new", name: "What's new", drawing: PAGE_DRAWINGS["whats-new"] },
};

/** VS Code settings for class suggestions in Blade (HTML CSS Support), with where ui.css is. */
const VSCODE_SETTINGS = `{
  "css.enabledLanguages": ["html", "blade"],
  "css.styleSheets": ["public/css/ui.css"],
  "[blade]": { "editor.quickSuggestions": { "strings": "on" } }
}`;

export function InstallPage() {
  return (
    <DocsPage
      current="install"
      group="Get started"
      title="Add ui.css"
      lead="One style file, one small script, and every component works. There is a default look, so nothing else is needed."
      places={[
        { id: "setup", name: "How it works" },
        { id: "editor", name: "Class suggestions in VS Code" },
      ]}
      after={GET_STARTED.datatables}
    >
      <Part id="setup" title="How it works">
        <InstallSteps />
      </Part>
      <Part
        id="editor"
        title="Class suggestions in VS Code"
        text={
          <>
            Type <code>ui-</code> inside <code>class=&quot;&quot;</code>, and VS Code lists every class in your ui.css. It works in Blade and in HTML.
          </>
        }
      >
        <ClassHints />
        <ol className="cx-steps">
          <li>
            <h3>Install HTML CSS Support</h3>
            <p>
              The extension by ecmel, from the{" "}
              <a href="https://marketplace.visualstudio.com/items?itemName=ecmel.vscode-html-css" target="_blank" rel="noopener noreferrer">
                VS Code Marketplace
              </a>
              . It reads your own ui.css, so it always knows the classes in your version.
            </p>
          </li>
          <li>
            <h3>Have a Blade extension</h3>
            <p>The official Laravel extension or Laravel Blade Snippets, so VS Code knows .blade.php files are Blade. Most Laravel projects already have one.</p>
          </li>
          <li>
            <h3>Add the settings</h3>
            <p>Paste them in this file in your project. They turn it on for Blade and say where ui.css is.</p>
            <Code name={<span>.vscode/settings.json</span>} code={VSCODE_SETTINGS} copy="Copy the VS Code settings" />
          </li>
        </ol>
        <ul className="cx-facts">
          <li>
            <b>Screen sizes</b> Type the class first, then pick the version you want: type <code>ui-text-2</code> and choose <code>md:ui-text-2xl</code>. Typing <code>md:</code> first gives it twice.
          </li>
          <li>
            <b>See what a class does</b> Ctrl+click it to open its rule in ui.css, or press Alt+F12 to peek at it in place.
          </li>
          <li>
            <b>Where it works</b> Inside <code>class=&quot;…&quot;</code> and <code>:class=&quot;…&quot;</code>, on plain tags and on Blade components. Not inside <code>@class([...])</code>.
          </li>
          <li>
            <b>After a new ui.css</b> Run “CSS: Clear style sheets cache” from the command palette, or open VS Code again.
          </li>
        </ul>
      </Part>
    </DocsPage>
  );
}
