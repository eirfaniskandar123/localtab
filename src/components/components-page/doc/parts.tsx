import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** A part of a page: its name, what it is about, and what it shows. */
export function Part({ id, title, text, children }: { id: string; title: string; text?: ReactNode; children?: ReactNode }) {
  return (
    <section id={id} className="cx-part" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{title}</h2>
      {text && <p className="cx-lead">{text}</p>}
      {children}
    </section>
  );
}

export interface Neighbour {
  href: string;
  name: string;
  drawing: string;
}

function Way({ to, name }: { to: Neighbour; name: "Previous" | "Next" }) {
  const Arrow = name === "Next" ? ArrowRight : ArrowLeft;
  return (
    <Link href={to.href} data-way={name}>
      <span className="pt-draw">
        <svg viewBox="0 0 160 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: to.drawing }} />
      </span>
      <span>
        <small>{name}</small>
        <b>{to.name}</b>
      </span>
      <Arrow aria-hidden="true" />
    </Link>
  );
}

/** The pages before and after this one, at the end of the page. */
export function Beside({ before, after, label = "Next and previous" }: { before?: Neighbour; after?: Neighbour; label?: string }) {
  return (
    <nav aria-label={label} className="cx-beside">
      {before && <Way to={before} name="Previous" />}
      {after && <Way to={after} name="Next" />}
    </nav>
  );
}
