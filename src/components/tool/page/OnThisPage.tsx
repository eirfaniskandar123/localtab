"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { shadesOf } from "@/components/home/shades";

export interface Place {
  id: string;
  name: string;
  under?: { id: string; name: string }[];
  /** The folder whose colour marks it. The page's own colour without one. */
  shade?: string;
}

/** The parts of the page, with a mark at the one that is being read. On a phone it's a row that stays at the top. */
export function OnThisPage({ places, title = "On this page" }: { places: Place[]; title?: string }) {
  const [on, setOn] = useState<string | null>(null);
  const nav = useRef<HTMLElement>(null);
  const mark = useRef<HTMLElement>(null);

  useEffect(() => {
    const heads = places.flatMap((p) => [p, ...(p.under ?? [])]).map((p) => document.getElementById(p.id)!);
    let frame = 0;
    const look = () => {
      frame = 0;
      // A little below where a heading stops after a click on its name.
      const line = parseFloat(getComputedStyle(heads[0]).scrollMarginTop) + 24;
      setOn(heads.findLast((h) => h.getBoundingClientRect().top <= line)?.id ?? heads[0].id);
    };
    const ask = () => {
      frame ||= requestAnimationFrame(look);
    };
    ask();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
    };
  }, [places]);

  // The mark moves to the name, and the row on a phone brings the name into view.
  useEffect(() => {
    const row = nav.current!;
    const place = () => {
      const a = on && row.querySelector<HTMLElement>(`[href="#${on}"]`);
      if (!a) return;
      Object.assign(mark.current!.style, { height: `${a.offsetHeight}px`, transform: `translateY(${a.offsetTop}px)`, opacity: "1" });
      const top = a.closest("[data-part]")!.querySelector<HTMLElement>("a")!;
      if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: top.offsetLeft - 20, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [on]);

  const colour = (p?: Place) => (p?.shade ? (shadesOf(p.shade) as CSSProperties) : undefined);
  const link = (p: { id: string; name: string }) => (
    <a href={`#${p.id}`} aria-current={on === p.id ? "location" : undefined}>
      {p.name}
    </a>
  );
  return (
    <div className="tf-toc">
      <b id="on-this-page">{title}</b>
      <nav ref={nav} aria-labelledby="on-this-page">
        <i ref={mark} aria-hidden="true" style={colour(places.find((p) => p.id === on))} />
        <ul>
          {places.map((p) => (
            <li key={p.id} style={colour(p)} data-part data-on={on === p.id || p.under?.some((u) => u.id === on) || undefined}>
              {link(p)}
              {p.under && (
                <ul>
                  {p.under.map((u) => (
                    <li key={u.id}>{link(u)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
