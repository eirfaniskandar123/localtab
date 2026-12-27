"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

/**
 * A button that opens all of the section's tools right under it, with the open one marked. The browser's own popover closes
 * it with Esc or a click beside it.
 */
export function AllTools({ title, columns, current, className, heading, children }: { title: string; columns: { name: string; tools: { slug: string; name: string }[] }[][]; current: string; className: string; /** The button is the page's title. */ heading?: boolean; children: ReactNode }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  // On the page, not the screen, so it scrolls along with its button.
  useEffect(() => {
    const p = panel.current!;
    const place = () => {
      const r = button.current!.getBoundingClientRect();
      const edge = innerWidth < 760 ? 8 : 16;
      const left = Math.max(edge, Math.min(r.left - 12, document.documentElement.clientWidth - p.offsetWidth - edge));
      Object.assign(p.style, { left: `${left + scrollX}px`, top: `${r.bottom + 10 + scrollY}px` });
    };
    const toggle = () => {
      const now = p.matches(":popover-open");
      setOpen(now);
      if (now) place();
    };
    p.addEventListener("toggle", toggle);
    addEventListener("resize", place);
    return () => {
      p.removeEventListener("toggle", toggle);
      removeEventListener("resize", place);
    };
  }, []);

  const opener = (
      <button ref={button} type="button" popoverTarget={id} aria-expanded={open} className={className}>
        {children}
        <ChevronDown aria-hidden="true" />
      </button>
  );
  return (
    <>
      {heading ? <h1>{opener}</h1> : opener}
      <div ref={panel} id={id} popover="auto" className="tl-panel" role="navigation" aria-label={title}>
        {columns.map((column) => (
          <div key={column[0].name}>
            {column.map((g) => (
              <section key={g.name}>
                <h2>{g.name}</h2>
                <ul>
                  {g.tools.map((t) => (
                    <li key={t.slug}>
                      <Link href={`/${t.slug}`} aria-current={t.slug === current ? "page" : undefined}>
                        {t.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
