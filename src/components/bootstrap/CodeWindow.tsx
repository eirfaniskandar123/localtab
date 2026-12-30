"use client";

import type { ReactNode } from "react";
import { CopyCode, highlight } from "@/components/ui-library/Code";
import { useInFolder } from "@/components/ui-library/folder";

/** A dark window with code in it, in light mode too. `end` stands at the right of its top line. */
export function CodeWindow({ file, code, copy, copyText, end, children }: { file: string; code?: string; copy?: string; copyText?: string; end?: ReactNode; children?: ReactNode }) {
  const mine = useInFolder();
  return (
    <div className="bp-win">
      <div className="bp-win-top">
        <span>{file}</span>
        {end}
        {copy && <CopyCode text={copyText ?? code!} label={copy} className="bp-copy" />}
      </div>
      {children ?? (
        <pre>
          <code dangerouslySetInnerHTML={{ __html: highlight(mine(code!)) }} />
        </pre>
      )}
    </div>
  );
}
