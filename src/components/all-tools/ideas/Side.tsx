"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef } from "react";
import { shadesOf } from "@/components/home/shades";
import { ALL } from "../list";
import { useFolder } from "./use-folder";

/** The folders at the left, and the tools of the one that is picked beside them, with what each does. On phones the folders are a row at the top. */
export function Side() {
  const [on, setOn] = useFolder(ALL[0].id);
  const box = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);

  // On a phone, the row brings the picked folder into view.
  useEffect(() => {
    const r = row.current!;
    const b = r.querySelector<HTMLElement>('[aria-pressed="true"]')!;
    if (r.scrollWidth > r.clientWidth) r.scrollTo({ left: b.offsetLeft - 20, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [on]);

  return (
    <div ref={box} className="ai-side">
      <div ref={row} className="ai-rail" role="group" aria-label="Folders">
        {ALL.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={on === f.id}
            style={shadesOf(f.id) as CSSProperties}
            onClick={() => {
              setOn(f.id);
              // A new list starts at its top.
              if (box.current!.getBoundingClientRect().top < 0) box.current!.scrollIntoView({ behavior: "instant" });
            }}
          >
            <i aria-hidden="true" />
            {f.name}
            <span aria-hidden="true">{f.tools.length}</span>
          </button>
        ))}
      </div>
      <div>
        {ALL.map((f) => (
          <section key={f.id} aria-labelledby={`t-${f.id}`} hidden={on !== f.id} style={shadesOf(f.id) as CSSProperties}>
            <div className="ai-side-head">
              <h2 id={`t-${f.id}`}>{f.title}</h2>
              <Link href={f.href} className="ai-page">
                Go to {f.title}
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
            <ul>
              {f.tools.map((t) => (
                <li key={t.href}>
                  <Link href={t.href}>
                    {t.name}
                    <small>{t.short}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
