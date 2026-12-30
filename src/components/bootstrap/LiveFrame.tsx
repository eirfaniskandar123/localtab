"use client";

import { useEffect, useRef, useState } from "react";
import { UI_RELEASE } from "@/lib/ui-theme/versions";
import { useLook } from "./look";
import { calm } from "./motion";

const cssOf = (look: string) => `/bootstrap-looks/${look}.css?v=${UI_RELEASE}`;

const SWEEP =
  "::view-transition-old(root){animation:none}::view-transition-new(root){animation:sweep .75s cubic-bezier(.65,0,.35,1)}@keyframes sweep{from{clip-path:circle(0 at 50% 50%)}to{clip-path:circle(75% at 50% 50%)}}";

interface Props {
  title: string;
  /** The page's HTML. Without it, the working data table. */
  html?: string;
  /** Its own light or dark; without it, the frame follows the site. */
  dark?: boolean;
  /** The page's own background, for an example that isn't made of cards. */
  plain?: boolean;
  css?: string;
  /** false: as tall as `minHeight`, with the page in the middle. */
  fit?: boolean;
  minHeight: number;
  /** It moves or reacts, so it needs ui.js. */
  script?: boolean;
  /** On the first screen: part of the served page, so it draws without waiting for the page's code. */
  first?: boolean;
  /** Bootstrap alone, without a look. */
  bare?: boolean;
  /** Light and dark spread over the page from its middle. */
  sweep?: boolean;
  /** Each time the page is put in, before it shows. */
  onDraw?: (d: Document) => void;
}

/**
 * A live example: a real Bootstrap page with a look's ui.css.
 *
 * The component library's own frame (BootstrapFrame) is sandboxed, because it can show a stranger's template. In Safari a
 * sandboxed frame without scripts doesn't run listeners from the page around it either, so nothing in it would react. This
 * one only ever gets the fixed examples of data.ts, so it has no sandbox.
 */
export function LiveFrame({ title, html, dark, plain, css = "", fit = true, minHeight, script, first, bare, sweep, onDraw }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const { look, dark: site } = useLook();
  const mode = (dark ?? site) ? "dark" : "light";
  const [near, setNear] = useState(!!first);
  const [page, setPage] = useState<Document | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [height, setHeight] = useState(minHeight);
  const latest = useRef(onDraw);
  latest.current = onDraw;

  useEffect(() => {
    // On a busy phone one call can carry several entries, the first of them "not there yet".
    const see = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "600px 0px" });
    see.observe(box.current!);
    return () => see.disconnect();
  }, []);

  // The document stays the same one: the look, the mode and the HTML change inside it.
  const [doc] = useState(() => (at: string) =>
    `<!doctype html><html lang="en" data-bs-theme="light"><head><meta charset="utf-8" id="page"><link rel="stylesheet" href="/vendor/fonts/fonts.css"><link rel="stylesheet" href="/vendor/bootstrap/bootstrap.min.css">${bare ? "" : `<link rel="stylesheet" id="look" href="${cssOf(at)}">`}<style>body{padding:${fit ? "clamp(16px,4vw,28px)" : "16px"};background:var(--${bare ? "bs-tertiary-bg" : plain ? "ui-bg" : "ui-surface"})}${fit ? "" : "body{display:grid;place-items:center;min-height:100vh}"}[data-new-look] body{transition:background-color .35s}${sweep ? SWEEP : ""}${css}@media (prefers-reduced-motion:reduce){*,::view-transition-new(root){transition:none!important;animation:none!important}}</style></head><body>${html ?? ""}</body></html>`,
  );
  const started = useRef<string | null>(null);
  if (near) started.current ??= doc(look.id);

  // The served page can finish the frame before React listens for "load".
  const loaded = () => {
    const d = frame.current?.contentDocument;
    if (d?.readyState === "complete" && d.getElementById("page")) setPage(d);
  };
  useEffect(loaded, [near]);

  useEffect(() => {
    if (!page) return;
    // Nothing in an example goes anywhere.
    const stop = (e: Event) => e.preventDefault();
    const onClick = (e: Event) => (e.target as Element).closest?.("a,button,input[type=submit]") && e.preventDefault();
    page.addEventListener("click", onClick);
    page.addEventListener("submit", stop);
    return () => {
      page.removeEventListener("click", onClick);
      page.removeEventListener("submit", stop);
    };
  }, [page]);

  const shown = useRef(html);
  useEffect(() => {
    if (!page) return;
    let live = true;
    if (html !== undefined && shown.current !== html) page.body.innerHTML = html;
    shown.current = html;
    const show = () => {
      latest.current?.(page);
      setDrawn(true);
    };
    if (script)
      import("./frame-script").then(
        (s) => {
          if (!live) return;
          s.start(page, html === undefined);
          show();
        },
        // Without its script the example still shows.
        () => live && show(),
      );
    else show();
    return () => {
      live = false;
    };
  }, [page, html, script]);

  const dressed = useRef(false);
  useEffect(() => {
    if (!page) return;
    const set = () => page.documentElement.setAttribute("data-bs-theme", mode);
    if (sweep && dressed.current && !calm() && "startViewTransition" in page) {
      const move = page.startViewTransition(set);
      // A quick second click ends the first move early, which is fine.
      for (const p of [move.ready, move.finished]) p.catch(() => {});
    } else set();
    dressed.current = true;
  }, [page, mode, sweep]);

  // The new look's file loads first, then takes the place of the old one, so the example is never without its CSS.
  useEffect(() => {
    const old = page?.getElementById("look");
    if (!page || !old || old.getAttribute("href") === cssOf(look.id)) return;
    const next = page.createElement("link");
    Object.assign(next, { rel: "stylesheet", href: cssOf(look.id) });
    next.onload = () => {
      next.id = "look";
      old.remove();
    };
    next.onerror = () => next.remove();
    page.documentElement.setAttribute("data-new-look", "");
    old.after(next);
    return () => {
      // Another look was chosen before this one was there.
      if (next.id !== "look") {
        next.onload = null;
        next.remove();
      }
    };
  }, [page, look.id]);

  useEffect(() => {
    if (!page || !fit) return;
    const size = new ResizeObserver(() => setHeight(Math.max(minHeight, Math.ceil(page.body.getBoundingClientRect().height))));
    size.observe(page.body);
    return () => size.disconnect();
  }, [page, fit, minHeight]);

  return (
    <div ref={box} className="bp-frame" data-first={first || undefined} data-fill={!fit || undefined} data-plain={plain || undefined} data-drawn={drawn || undefined} style={{ minHeight }}>
      {started.current && <iframe ref={frame} title={title} srcDoc={started.current} onLoad={loaded} style={fit ? { height } : undefined} />}
    </div>
  );
}
