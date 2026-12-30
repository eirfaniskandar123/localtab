"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { type Mode, useShown } from "./view";

/**
 * A small live example in your theme, in the page itself: a shadow root keeps the site's own styles out of it.
 * It is a picture unless it is `live`: then you can press what is in it.
 */
export function Example({ html, sheet, mode, live, wire, className }: { html: string; /** Another look than the theme's own. */ sheet?: CSSStyleSheet | null; mode?: Mode; live?: boolean; /** Runs with what is in it. Keep the same function between renders. */ wire?: (ground: HTMLElement) => (() => void) | void; className?: string }) {
  const shown = useShown();
  const host = useRef<HTMLSpanElement>(null);
  const css = sheet ?? shown.sheet;
  const look = shown.darkOff ? "light" : (mode ?? shown.mode);
  const ground = () => host.current!.shadowRoot!.firstElementChild as HTMLElement;
  useLayoutEffect(() => {
    const el = host.current!;
    if (!el.shadowRoot) {
      const box = document.createElement("div");
      box.className = "ground";
      el.attachShadow({ mode: "open" }).append(box);
    }
    if (css) el.shadowRoot!.adoptedStyleSheets = [css];
  }, [css]);
  useLayoutEffect(() => ground().setAttribute("data-bs-theme", look), [look]);
  useLayoutEffect(() => {
    ground().innerHTML = html;
  }, [html]);
  useEffect(() => wire?.(ground()), [wire, html]);
  return <span ref={host} className={cn("tb-example", className)} inert={!live} aria-hidden={live ? undefined : true} />;
}
