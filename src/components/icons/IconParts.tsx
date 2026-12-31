"use client";

import type { ReactNode } from "react";
import { CopyCode, highlight } from "@/components/ui-library/Code";
import { useInFolder } from "@/components/ui-library/folder";
import { Slider } from "@/components/ui/slider";

/** A dark window with code in it, in light mode too. */
export function Window({ file, code, copy }: { file: string; code: string; copy: string }) {
  const mine = useInFolder();
  return (
    <div className="ic-win">
      <div>
        <span>{mine(file)}</span>
        <CopyCode text={code} label={copy} className="ic-copy" />
      </div>
      <pre>
        <code dangerouslySetInnerHTML={{ __html: highlight(mine(code)) }} />
      </pre>
    </div>
  );
}

/** A slider with its name before it, and its value after it. A value past the ends keeps its number. */
export function Slide({ name, label = name, value, min, max, step = 1, onChange, children }: { name: string; label?: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void; children: ReactNode }) {
  return (
    <div className="ic-slide">
      <span>{name}</span>
      <Slider aria-label={label} min={min} max={max} step={step} value={[Math.min(max, Math.max(min, value))]} onValueChange={([n]) => onChange(n)} />
      {children}
    </div>
  );
}

/** A part of the work: its name and what it is for, and the part itself beside them. */
export const Part = ({ n, title, lead, children }: { n?: number; title: string; lead: ReactNode; children: ReactNode }) => (
  <section aria-label={title} className="tb-part ic-part" data-plain={n ? undefined : ""}>
    <div>
      {n && <i aria-hidden="true">{n}</i>}
      <h2>{title}</h2>
      <p>{lead}</p>
    </div>
    <div>{children}</div>
  </section>
);
