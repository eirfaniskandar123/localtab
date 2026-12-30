import type { ReactNode } from "react";

/** Some settings of a step under one name. The note is a short line below it. */
export function ChipGroup({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="tb-group">
      <h3>{title}</h3>
      {note && <p>{note}</p>}
      <div>{children}</div>
    </section>
  );
}
