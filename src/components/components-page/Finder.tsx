"use client";

import { Search, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { calm } from "@/components/bootstrap/motion";

export interface Group {
  id: string;
  label: string;
  count: number;
}

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ");

/**
 * The bar that stays on top of the list, with a field that narrows it down and the groups to pick from, around the list itself.
 * The list is made on the server. This only hides parts of it, so none of its text and drawings are in the script.
 */
export function Finder({ groups, children }: { groups: Group[]; children: ReactNode }) {
  const all = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [find, setFind] = useState("");
  const [found, setFound] = useState<Record<string, number> | null>(null);
  /** The group that is shown, or nothing for all of them. */
  const [only, setOnly] = useState<string | null>(null);

  /** Shows the parts of the list that have these words, in one group or in all of them. */
  const show = (text: string, group: string | null) => {
    setFind(text);
    setOnly(group);
    // The address keeps the group, so going back to this page or sharing it shows the same.
    if (group !== only) history.replaceState(history.state, "", group ? `#${group}` : location.pathname);
    const words = plain(text).split(" ").filter(Boolean);
    const now: Record<string, number> = {};
    let first = true;
    for (const { id } of groups) {
      const part = document.getElementById(id)!;
      const cells = [...part.querySelectorAll<HTMLElement>("[data-find]")];
      for (const c of cells) c.hidden = !words.every((w) => c.dataset.find!.includes(w));
      now[id] = cells.filter((c) => !c.hidden).length;
      part.hidden = !now[id] || (!!group && group !== id);
      part.querySelector("[data-count]")!.textContent = String(now[id]);
      part.toggleAttribute("data-first", first && !part.hidden);
      first &&= part.hidden;
    }
    setFound(words.length ? now : null);
    // The list gets shorter, so show it from its start and not from where it was left.
    const top = all.current!.getBoundingClientRect().top;
    if (top < 0) scrollBy({ top, behavior: "instant" });
  };
  /** New words look through every group again. */
  const narrow = (text: string) => {
    // Someone who searches wants to see what is there, so nothing waits any more.
    for (const c of all.current!.querySelectorAll<HTMLElement>("[data-draws='later']")) c.dataset.draws = "";
    show(text, null);
  };

  // An address like /components#charts opens that group.
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!groups.some((g) => g.id === id)) return;
    show("", id);
    all.current!.scrollIntoView({ behavior: "instant" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // On a narrow screen the names are a row that moves along.
  useEffect(() => {
    const row = strip.current!;
    const a = row.querySelector<HTMLElement>("[aria-pressed='true']");
    if (a && row.scrollWidth > row.clientWidth) row.scrollTo({ left: a.offsetLeft - 20, behavior: calm() ? "instant" : "smooth" });
  }, [only]);

  // A drawing draws itself the first time it comes on the screen. Those on the first screen are there already.
  useEffect(() => {
    if (calm()) return;
    const cells = [...all.current!.querySelectorAll<HTMLElement>("[data-draws]")].filter((c) => c.getBoundingClientRect().top > innerHeight);
    const see = new IntersectionObserver(
      (es) => {
        const seen = es.filter((e) => e.isIntersecting && (e.target as HTMLElement).dataset.draws === "later");
        seen.forEach((e, i) => {
          const cell = e.target as HTMLElement;
          see.unobserve(cell);
          cell.style.setProperty("--after", `${Math.min(i, 8) * 30}ms`);
          cell.dataset.draws = "now";
        });
      },
      { threshold: 0.25 },
    );
    for (const c of cells) {
      c.dataset.draws = "later";
      see.observe(c);
    }
    return () => {
      see.disconnect();
      for (const c of cells) c.dataset.draws = "";
    };
  }, []);

  const total = found && Object.values(found).reduce((a, b) => a + b, 0);
  return (
    <div ref={all} className="cp-all">
      <div className="cp-bar">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (total) all.current!.querySelector<HTMLElement>("section:not([hidden]) [data-find]:not([hidden]) a")!.click();
          }}
        >
          <Search aria-hidden="true" />
          <input type="text" inputMode="search" enterKeyHint="go" autoComplete="off" spellCheck={false} value={find} onChange={(e) => narrow(e.target.value)} onKeyDown={(e) => e.key === "Escape" && narrow("")} placeholder="Find a component" aria-label="Find a component" />
          {find && (
            <button type="button" aria-label="Clear" onClick={(e) => (narrow(""), e.currentTarget.form!.querySelector("input")!.focus())}>
              <X aria-hidden="true" />
            </button>
          )}
        </form>
        <div ref={strip} className="cp-groups" role="group" aria-label="Groups">
          <ul>
            <li>
              <button type="button" aria-pressed={!only} onClick={() => show(find, null)}>
                All
              </button>
            </li>
            {groups.map((g) => (
              <li key={g.id} hidden={!!found && !found[g.id]}>
                <button type="button" aria-pressed={only === g.id} onClick={() => show(find, g.id)}>
                  {g.label} <span>{found ? found[g.id] : g.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="sr-only" role="status">
        {found && (total === 1 ? "1 match" : `${total} matches`)}
      </p>
      {children}
      {total === 0 && (
        <div className="cp-none">
          <p>Nothing matches “{find.trim()}”.</p>
          <button type="button" onClick={() => narrow("")}>
            Show all components
          </button>
        </div>
      )}
    </div>
  );
}
