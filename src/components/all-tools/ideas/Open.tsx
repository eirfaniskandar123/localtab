"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, Fragment, useLayoutEffect, useRef } from "react";
import { shadesOf } from "@/components/home/shades";
import { ALL } from "../list";
import { useFolder } from "./use-folder";

/** Closed folders in rows. One opens where it stands, with its names below it. */
export function Open() {
  const [on, setOn] = useFolder(null);
  // When a folder above closes, the pressed one stays under the finger.
  const held = useRef<{ el: HTMLElement; top: number }>(null);
  useLayoutEffect(() => {
    const h = held.current;
    held.current = null;
    if (h) scrollBy({ top: h.el.getBoundingClientRect().top - h.top, behavior: "instant" });
  }, [on]);

  return (
    <div className="ai-open">
      {ALL.map((f) => {
        const open = on === f.id;
        return (
          <Fragment key={f.id}>
            <h2 id={f.id} className="fp-next" data-open={open || undefined} style={shadesOf(f.id) as CSSProperties}>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`in-${f.id}`}
                onClick={(e) => {
                  held.current = { el: e.currentTarget, top: e.currentTarget.getBoundingClientRect().top };
                  setOn(open ? null : f.id);
                }}
              >
                <i className="fp-next-back" />
                <i className="fp-next-sheet" />
                <i className="fp-next-sheet" />
                <i className="fp-next-front" />
                <b>{f.title}</b>
                <em aria-hidden="true">{f.tools.length}</em>
              </button>
            </h2>
            <div id={`in-${f.id}`} className="ai-in" hidden={!open} style={shadesOf(f.id) as CSSProperties}>
              <ul>
                {f.tools.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href}>{t.name}</Link>
                  </li>
                ))}
              </ul>
              <Link href={f.href} className="ai-page">
                Go to {f.title}
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
