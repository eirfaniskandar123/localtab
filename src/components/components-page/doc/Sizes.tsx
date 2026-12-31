"use client";

import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";

/** Where an icon and the words beside it are in the display, and their real sizes. */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  icon: number;
  text: number;
  /** The room between the two, when there are words. */
  gap: { x: number; w: number; size: number } | null;
}
const round = (n: number) => Math.round(n * 10) / 10;

/** Measures the drawn icon and its words, again whenever one of them changes. They can be drawn larger than they are. */
export function useSizes(on?: boolean) {
  const [box, setBox] = useState<Box | null>(null);
  const seen = useRef<ResizeObserver | null>(null);
  useEffect(() => () => seen.current?.disconnect(), []);
  const measure = useCallback(
    (d: Document | null) => {
      if (!on || !d?.defaultView) return;
      const read = () => {
        const svg = d.querySelector<SVGElement>("[data-spot] svg");
        // Before its ui.css is there, it has the browser's own size.
        if (!svg || !d.getElementById("pt")?.textContent) return;
        const by = svg.getBoundingClientRect();
        const style = d.defaultView!.getComputedStyle(svg);
        const icon = parseFloat(style.width);
        if (!by.width || !icon) return;
        const zoom = by.width / icon;
        const words = svg.nextSibling;
        const range = d.createRange();
        if (words) range.selectNodeContents(words);
        const text = words ? range.getBoundingClientRect() : null;
        setBox({
          x: by.x,
          y: by.y,
          w: (text ? text.right : by.right) - by.x,
          h: by.height,
          color: style.color,
          icon: round(icon),
          text: round(parseFloat(style.fontSize)),
          gap: text && { x: by.right, w: text.x - by.right, size: round((text.x - by.right) / zoom) },
        });
      };
      seen.current?.disconnect();
      seen.current = new ResizeObserver(read);
      for (const el of [d.body, ...d.querySelectorAll("[data-spot] *")]) seen.current.observe(el);
      read();
    },
    [on],
  );
  return { box, measure };
}

/** Lines around the icon and its words, with the sizes beside them, as on the Button page. */
export function SizeLines({ box }: { box: Box }) {
  return (
    <div className="cx-dims" aria-hidden="true" style={{ "--draw": box.color, "--x": `${box.x}px`, "--y": `${box.y}px`, "--w": `${box.w}px`, "--h": `${box.h}px` } as CSSProperties}>
      <i data-line="left" />
      <i data-line="right" />
      <i data-line="top" />
      <i data-line="bottom" />
      <b />
      <b />
      <b />
      <b />
      <span data-size="corner">Icon {box.icon} px</span>
      {box.gap && (
        <span data-size="gap" style={{ "--at": `${box.gap.x}px`, "--p": `${box.gap.w}px` } as CSSProperties}>
          Gap {box.gap.size} px
        </span>
      )}
    </div>
  );
}

/** The same numbers in a row, for a phone: there is no room for the words around the icon. */
export function SizeList({ box }: { box: Box }) {
  return (
    <dl className="cx-specs">
      {[["Icon", box.icon] as const, ...(box.gap ? [["Gap", box.gap.size] as const, ["Text", box.text] as const] : [])].map(([name, n]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{n} px</dd>
        </div>
      ))}
    </dl>
  );
}
