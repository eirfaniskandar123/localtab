"use client";

import { createContext, useContext, useLayoutEffect, useRef } from "react";

interface Setting {
  /** The setting that is open, like "corners" or "x:0". */
  open: string | null;
  setOpen: (key: string | null) => void;
  /** The colour you looked at last. The Buttons step starts with it. */
  colour: string;
  setColour: (name: string) => void;
}
/** Which setting is open. The stage above the settings shows what it changes. */
export const Settings = createContext<Setting>({ open: null, setOpen: () => undefined, colour: "primary", setColour: () => undefined });
export const useSetting = () => useContext(Settings);

/** When a click opens one part and closes a long one above it, the page scrolls along, so what was clicked stays under the pointer. Call the result with the button, before the change. */
export function useHold(open: string | null) {
  const held = useRef<{ el: HTMLElement; top: number } | null>(null);
  useLayoutEffect(() => {
    const h = held.current;
    held.current = null;
    if (!h?.el.isConnected) return;
    const moved = h.el.getBoundingClientRect().top - h.top;
    if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: "instant" });
  }, [open]);
  return (el: HTMLElement) => {
    held.current = { el, top: el.getBoundingClientRect().top };
  };
}
