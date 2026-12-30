"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useHold } from "../view";
import { chipId, detailsId } from "./Chip";

export interface CardDetails {
  /** The setting it belongs to. */
  key: string;
  title: string;
  sub?: string;
  /** A control above the rest (the name of a colour of your own). */
  head?: ReactNode;
  body: ReactNode;
}

interface Card {
  open: CardDetails | null;
  /** Was open until a moment ago, and is still folding away. */
  leaving: CardDetails | null;
  /** It took the place of another one, so it doesn't unfold again. */
  swapped: boolean;
  /** Call before a click changes what is open: that setting then stays under the pointer. */
  hold: (el: HTMLElement) => void;
}
const Ctx = createContext<Card>({ open: null, leaving: null, swapped: false, hold: () => undefined });
export const useCard = () => useContext(Ctx);

const FOLD = 220;

/** A step: its settings in a row. The details of the one you click open below them, one at a time. */
export function ThemeCard({
  label,
  title = label,
  lead,
  children,
  details,
  onClose,
  before,
  after,
  list,
}: {
  label: string;
  title?: string;
  lead: string;
  children: ReactNode;
  details: CardDetails | null;
  onClose: () => void;
  /** Above and below the settings. */
  before?: ReactNode;
  after?: ReactNode;
  /** The settings below each other instead of in a row (the ticks of Export). */
  list?: boolean;
}) {
  const [leaving, setLeaving] = useState<CardDetails | null>(null);
  const was = useRef<CardDetails | null>(null);
  const key = details?.key ?? null;
  const [keys, setKeys] = useState<{ now: string | null; before: string | null }>({ now: key, before: null });
  if (keys.now !== key) setKeys({ now: key, before: keys.now });
  const hold = useHold(key);

  // When nothing takes its place, the open one folds away. Another one opens at once.
  useLayoutEffect(() => {
    const last = was.current;
    was.current = details;
    if (last && !key) setLeaving(last);
    else if (key) setLeaving(null);
    // Only the setting that is open matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => setLeaving(null), FOLD);
    return () => clearTimeout(t);
  }, [leaving]);
  useEffect(() => {
    was.current = details;
  }, [details]);

  // The first one that opens can be below the screen: the page goes down until it shows, or its setting reaches the stage.
  const swapped = !!keys.before && !!key;
  useEffect(() => {
    const fold = !swapped && key && document.getElementById(detailsId(key));
    const chip = fold && document.getElementById(chipId(key));
    if (!fold || !chip) return;
    const stage = document.querySelector<HTMLElement>(".tb-preview");
    const over = stage && getComputedStyle(stage).position === "sticky" ? stage.offsetHeight : 0;
    const need = fold.getBoundingClientRect().top + (fold.querySelector<HTMLElement>(".tb-details")?.offsetHeight ?? 0) + 16 - innerHeight;
    const by = Math.min(need, chip.getBoundingClientRect().top - over - 10);
    if (by > 0) scrollBy({ top: by, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    // Only when one opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !key || e.defaultPrevented) return;
    // A colour picker or menu inside the details closes first.
    if ((e.target as Element).closest('[role="dialog"],[role="listbox"],[role="menu"]')) return;
    e.preventDefault();
    onClose();
    document.getElementById(chipId(key))?.focus();
  };

  return (
    <Ctx.Provider value={{ open: details, leaving, swapped, hold }}>
      <div role="group" aria-label={label} onKeyDown={onKeyDown} className="tb-step">
        <div className="tb-step-head">
          <h2>{title}</h2>
          <p>{lead}</p>
        </div>
        {before}
        <div className={list ? "tb-list" : "tb-chips"}>{children}</div>
        {after}
      </div>
    </Ctx.Provider>
  );
}
