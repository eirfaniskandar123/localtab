"use client";

import { useState } from "react";
import { UI_SCRIPT } from "@/lib/ui-theme/ui-script-text";
import { Code } from "./Code";

/** The whole of ui.js to paste, for people who can't add a file. It is long, so it's on the page only while it's open. */
export function PasteScript() {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Can&apos;t add a file? Paste the script instead</summary>
      {open && (
        <>
          <p>
            Paste it once in your page, before <code>&lt;/body&gt;</code>. Then leave the ui.js line out.
          </p>
          <Code name={<span>The whole script</span>} code={UI_SCRIPT} copy="Copy the script" />
        </>
      )}
    </details>
  );
}
