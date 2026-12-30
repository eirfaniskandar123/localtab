"use client";

import type { ReactNode } from "react";

/** A small heading over a part of the details. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h4>{title}</h4>
      {children}
    </section>
  );
}

/** One option in a list: a sample, a name and what it does. */
export function Choice({ selected, onClick, lead, title, desc, titleStyle }: { selected: boolean; onClick: () => void; lead?: ReactNode; title: string; desc?: string; titleStyle?: React.CSSProperties }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className="tb-choice">
      {lead}
      <span>
        <b style={titleStyle}>{title}</b>
        {desc && <small>{desc}</small>}
      </span>
    </button>
  );
}
