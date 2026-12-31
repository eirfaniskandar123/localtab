"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import { UI_JS_LINE, UI_JS_LINE_HTML } from "@/components/ui-library/ScriptSetup";
import { UI_RELEASE } from "@/lib/ui-theme/versions";
import { Code } from "./Code";
import { useLib } from "./library";
import { PasteScript } from "./PasteScript";
import { LINK, LINK_HTML } from "./SetUp";
import { CodeChoice } from "./ShowIn";

const BUTTON = `<button type="button" class="ui-btn ui-btn-primary">It works</button>`;
const CENTRE = "body>.p-4{display:grid;justify-items:center;padding:12px!important}";

/** From nothing to a page where every component works, with something to see at the end. */
export function InstallSteps() {
  const lib = useLib();
  const html = lib.lang === "html";
  const lines = [html ? LINK_HTML : LINK, html ? UI_JS_LINE_HTML : UI_JS_LINE].join("\n");
  const page = html ? "your-page.html" : "resources/views/welcome.blade.php";
  return (
    <>
      <div className="cx-way">
        <CodeChoice label="Your project uses" />
        <p>{html ? "For any page with Bootstrap 5.3." : "For a Laravel project with Bootstrap 5.3."}</p>
      </div>
      <ol className="cx-steps">
        <li>
          <h3>Save the two files</h3>
          <p>
            Put <code>ui.css</code> in <code>{html ? "css" : "public/css"}</code> and <code>ui.js</code> in <code>{html ? "js" : "public/js"}</code>. The script is for select menus, colour fields, date and time pickers, charts and data tables. Without those, you can leave it out.
          </p>
          <p className="cx-links">
            <a href="/ui.css" download="ui.css">
              <Download aria-hidden="true" /> ui.css (default look)
            </a>
            <a href="/ui.js" download="ui.js">
              <Download aria-hidden="true" /> ui.js {UI_RELEASE}
            </a>
          </p>
        </li>
        <li>
          <h3>Add the lines, after Bootstrap</h3>
          <p>The lit lines go in your {html ? "page" : "layout"}, once. Your own Bootstrap styles don&apos;t change.</p>
          <Code name={<span>{html ? "your-page.html" : "resources/views/layouts/app.blade.php"}</span>} code={`<head>\n    … your Bootstrap line …\n${lines.replace(/^/gm, "    ")}\n</head>`} add={lines} copy="Copy the ui.css and ui.js lines" />
          <p>
            Do you add content later, with Livewire or fetch? Call <code>uiEnhance(element)</code> after it.
          </p>
          <PasteScript />
        </li>
        <li>
          <h3>See if it works</h3>
          <p>Paste this button in your page. If it stays a plain grey one, your page can&apos;t find ui.css: check the folder and the name of the file.</p>
          <div className="cx-result">
            <Code name={<span>{page}</span>} code={BUTTON} copy="Copy the button" />
            <div data-mode={lib.mode} style={{ backgroundColor: lib.ground } as CSSProperties}>
              <span>On your page</span>
              <LazyFrame title="The button on your page" html={BUTTON} theme={{ css: `${lib.exampleCss}\n${CENTRE}`, mode: lib.mode, font: lib.font }} minHeight={62} live />
            </div>
          </div>
        </li>
        <li>
          <h3>Copy your first component</h3>
          <p>{html ? "Every page of a component has HTML that is ready to paste." : "You save a component once, in your components folder. After that you use it by its name."} To change the look later, swap ui.css for your own. The code you copied stays the same.</p>
          <p className="cx-links">
            <Link href="/components">All components</Link>
            <Link href="/theme-builder">Make your own look</Link>
          </p>
        </li>
      </ol>
    </>
  );
}
