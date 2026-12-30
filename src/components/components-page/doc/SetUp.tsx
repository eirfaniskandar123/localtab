"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { CopyButton } from "@/components/ui-library/Code";
import { FileBrowser } from "@/components/ui-library/FileBrowser";
import { ScriptSetup, UI_JS_LINE, UI_JS_LINE_HTML } from "@/components/ui-library/ScriptSetup";
import { componentFiles } from "@/lib/ui-theme/component-files";
import { componentById, filesFor } from "@/lib/ui-theme/components";
import { UI_RELEASE } from "@/lib/ui-theme/versions";
import { useLib } from "./library";

const LINK = `<link rel="stylesheet" href="{{ asset('css/ui.css') }}">`;
const LINK_HTML = `<link rel="stylesheet" href="css/ui.css">`;

const Line = ({ code, label }: { code: string; label: string }) => (
  <div className="cx-line">
    <code>{code}</code>
    <CopyButton text={code} label={label} className="cx-plain" />
  </div>
);

/** What to add once, and which files to save. */
export function SetUp({ id }: { id: string }) {
  const c = componentById(id)!;
  const html = useLib().lang === "html";
  const files = filesFor(c).length;
  const icons = componentFiles(c).find((f) => f.section === "Icons")?.icons;
  return (
    <ol className="cx-steps">
      <li>
        <h3>Add {c.script ? "ui.css and ui.js" : "ui.css"}</h3>
        <p>Once, in your layout, after Bootstrap.{c.script && ` This component needs ui.js ${UI_RELEASE} or later. If you added an older one, replace it.`}</p>
        <Line code={html ? LINK_HTML : LINK} label="Copy the ui.css line" />
        {c.script && <Line code={html ? UI_JS_LINE_HTML : UI_JS_LINE} label="Copy the ui.js line" />}
        <p className="cx-links">
          <a href="/ui.css" download="ui.css">
            <Download aria-hidden="true" /> ui.css (default look)
          </a>
          {c.script && (
            <a href="/ui.js" download="ui.js">
              <Download aria-hidden="true" /> ui.js {UI_RELEASE}
            </a>
          )}
          <Link href="/theme-builder">Make your own look</Link>
        </p>
        {c.script && (
          <details>
            <summary>Can&apos;t add a file? Paste the script instead</summary>
            <ScriptSetup html={html} compact />
          </details>
        )}
      </li>
      <li>
        <h3>For Blade, save {files === 1 ? "the file" : `${files} files`}</h3>
        <p>
          {files === 1 ? "It goes" : "They go"} in <code>resources/views/components/pt</code>. Plain HTML needs no files.
        </p>
        <p className="cx-links">
          <a href="#files">See the component files</a>
        </p>
      </li>
      {icons && (
        <li>
          <h3>For Blade, add its icons</h3>
          <p>
            They go in <code>public/ui-icons.min.svg</code>. Without them, the icons show blank.
          </p>
          <p className="cx-links">
            <Link href={`/icons?add=${icons.join(",")}`}>Export the file from Icons</Link>
          </p>
        </li>
      )}
    </ol>
  );
}

export function Files({ id }: { id: string }) {
  return <FileBrowser key={id} c={componentById(id)!} lib={useLib()} />;
}
