"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FrameProps } from "./Frame";
import { useLook } from "./look";

const Frame = dynamic(() => import("./Frame"), { ssr: false });

interface Props {
  title: string;
  html: FrameProps["html"];
  /** Its own light or dark; without it, the frame follows the site. */
  dark?: boolean;
  /** The page's own background, for an example that isn't made of cards. */
  plain?: boolean;
  css?: string;
  /** false: as tall as `minHeight`, with the page in the middle. */
  fit?: boolean;
  minHeight: number;
  onDraw?: (d: Document) => void;
}

/** A live example. Its code loads when it comes near the screen, and it fades in once it is drawn. */
export function LiveFrame({ title, html, dark, plain, css = "", fit = true, minHeight, onDraw }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const { look, dark: site } = useLook();
  const [near, setNear] = useState(false);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const see = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "500px 0px" });
    see.observe(box.current!);
    return () => see.disconnect();
  }, []);
  const latest = useRef(onDraw);
  latest.current = onDraw;
  const draw = useCallback((d: Document) => {
    latest.current?.(d);
    // The look's CSS goes in right after the page, so the first picture is already the finished one.
    requestAnimationFrame(() => setDrawn(true));
  }, []);
  return (
    <div ref={box} className="bp-frame" data-plain={plain || undefined} data-drawn={drawn || undefined} style={{ minHeight }}>
      {near && (
        <Frame
          title={title}
          html={html}
          look={look.id}
          dark={dark ?? site}
          css={`body{padding:${fit ? "clamp(16px,4vw,28px)" : "16px"};background:var(--ui-${plain ? "bg" : "surface"})}${fit ? "" : "body{display:grid;place-items:center;min-height:100vh}"}${css}@media (prefers-reduced-motion:reduce){*{transition:none!important}}`}
          fit={fit}
          minHeight={minHeight}
          onDraw={draw}
        />
      )}
    </div>
  );
}
