"use client";

import { Check, Download } from "lucide-react";
import { ThemeChoice } from "@/components/ui-library/ThemeBar";
import { RELEASES, UI_RELEASE, UI_VERSION, versionName } from "@/lib/ui-theme/versions";
import { useLib } from "./library";

const [NEWEST] = RELEASES;

/** The files to get, and what your own ui.css has of them. */
export function MyCss() {
  const lib = useLib();
  const upToDate = lib.fileVersion !== null && lib.fileVersion >= UI_VERSION;
  return (
    <section id="newest" aria-label="The newest version" className="cx-card cx-newest">
      <div>
        <b>{UI_RELEASE}</b>
        <div>
          <p>{NEWEST.title}</p>
          <p className="cx-links">
            <a href="/ui.css" download="ui.css">
              <Download aria-hidden="true" /> ui.css (default look)
            </a>
            <a href="/ui.js" download="ui.js">
              <Download aria-hidden="true" /> ui.js
            </a>
          </p>
        </div>
      </div>
      <div>
        <div>
          <h2>Do you have your own ui.css?</h2>
          <p>Open it here to see what is new since your version. You also get the new file in your own colours.</p>
        </div>
        <div className="cx-look">
          <ThemeChoice lib={lib} />
        </div>
        {upToDate && (
          <p role="status">
            <Check aria-hidden="true" />
            {lib.file?.label} is {versionName(lib.fileVersion!)}, up to date. A fix like {UI_RELEASE} only changes the last number: your file&apos;s first line says yours.
          </p>
        )}
      </div>
    </section>
  );
}

/** Where your own file is in the list: everything above it is new to you. */
export function YouAreHere({ level, above }: { level: number; /** The level of the version above this one. */ above?: number }) {
  const lib = useLib();
  if (lib.fileVersion === null || !lib.file || lib.fileVersion >= UI_VERSION) return null;
  if (level > lib.fileVersion || (above !== undefined && above <= lib.fileVersion)) return null;
  return (
    <li className="cx-here">
      <b>{lib.file.label}</b> is {versionName(lib.fileVersion)}. Everything above this line is new to it.
    </li>
  );
}
