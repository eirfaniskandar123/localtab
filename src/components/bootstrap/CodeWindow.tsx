"use client";

import type { ReactNode } from "react";
import { CopyButton, highlight } from "@/components/ui-library/Code";

/** A dark window with code in it, in light mode too. `end` stands at the right of its top line. */
export function CodeWindow({ file, code, copy, copyText, end, children }: { file: string; code?: string; copy?: string; copyText?: string; end?: ReactNode; children?: ReactNode }) {
  return (
    <div className="bp-win">
      <div className="bp-win-top">
        <span>{file}</span>
        {end}
        {copy && <CopyButton text={copyText ?? code!} label={copy} className="bp-copy" />}
      </div>
      {children ?? (
        <pre>
          <code dangerouslySetInnerHTML={{ __html: highlight(code!) }} />
        </pre>
      )}
    </div>
  );
}
