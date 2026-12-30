"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useHold, useOpenSetting } from "../view";
import { chipId } from "./Chip";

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
  /** Call before a click changes what is open: that setting then stays under the pointer. */
  hold: (el: HTMLElement) => void;
}
const Ctx = createContext<Card>({ open: null, leaving: null, hold: () => undefined });
export const useCard = () => useContext(Ctx);

const FOLD = 220;

/** A step: its settings as rows. The details of the one you click open right below it, one at a time. */
export function ThemeCard({ label, title = label, lead, children, details, onClose }: { label: string; title?: string; lead: string; children: ReactNode; details: CardDetails | null; onClose: () => void }) {
  const [leaving, setLeaving] = useState<CardDetails | null>(null);
  const was = useRef<CardDetails | null>(null);
  const key = details?.key ?? null;
  const hold = useHold(key);

  // When nothing takes its place, the open one folds away. Another one opens at once.
  useLayoutEffect(() => {
    const before = was.current;
    was.current = details;
    if (before && !key) setLeaving(before);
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

  const tell = useOpenSetting();
  useEffect(() => {
    tell(key);
    return () => tell(null);
  }, [key, tell]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !key || e.defaultPrevented) return;
    // A colour picker or menu inside the details closes first.
    if ((e.target as Element).closest('[role="dialog"],[role="listbox"],[role="menu"]')) return;
    e.preventDefault();
    onClose();
    document.getElementById(chipId(key))?.focus();
  };

  return (
    <Ctx.Provider value={{ open: details, leaving, hold }}>
      <div role="group" aria-label={label} onKeyDown={onKeyDown} className="tb-step">
        <div className="tb-step-head">
          <h2>{title}</h2>
          <p>{lead}</p>
        </div>
        {children}
      </div>
    </Ctx.Provider>
  );
}
