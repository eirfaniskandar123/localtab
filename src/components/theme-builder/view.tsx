"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { exampleCss } from "@/lib/ui-theme/library";
import type { UiSettings } from "@/lib/ui-theme/settings";

export type Mode = "light" | "dark";

interface View {
  /** The setting you touched last, like "corners" or "x:0". The page below points at what it changes. */
  at: string | null;
  setAt: (key: string | null) => void;
  /** The colour you looked at last. The Buttons step starts with it. */
  colour: string;
  setColour: (name: string) => void;
  /** Light or dark, for every example on the page. */
  mode: Mode;
  pickMode: (m: Mode) => void;
  /** This theme has no dark mode. */
  darkOff: boolean;
  /** The theme's look for the small examples. */
  sheet: CSSStyleSheet | null;
}
const nothing = () => undefined;
export const Shown = createContext<View>({ at: null, setAt: nothing, colour: "primary", setColour: nothing, mode: "light", pickMode: nothing, darkOff: false, sheet: null });
export const useShown = () => useContext(Shown);

/** Light or dark: the same as the site until you pick one. */
export function useMode() {
  const [mode, setMode] = useState<Mode>("light");
  const picked = useRef(false);
  useEffect(() => {
    const html = document.documentElement;
    const read = () => !picked.current && setMode(html.classList.contains("dark") ? "dark" : "light");
    read();
    const see = new MutationObserver(read);
    see.observe(html, { attributeFilter: ["class"] });
    return () => see.disconnect();
  }, []);
  return [
    mode,
    (m: Mode) => {
      picked.current = true;
      setMode(m);
    },
  ] as const;
}

/** One stylesheet with a theme's look. Every example that uses it changes with it. */
export function useSheet(s: UiSettings) {
  const [sheet] = useState(() => (typeof window === "undefined" ? null : new CSSStyleSheet()));
  useLayoutEffect(() => sheet?.replaceSync(exampleCss(s)), [sheet, s]);
  return sheet;
}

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
