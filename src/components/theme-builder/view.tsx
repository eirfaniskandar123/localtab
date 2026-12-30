"use client";

import { createContext, useContext, useLayoutEffect, useRef } from "react";

/** Tells the page which setting is open, so the preview can point at the parts it changes. */
export const OpenSetting = createContext<(key: string | null) => void>(() => undefined);
export const useOpenSetting = () => useContext(OpenSetting);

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
