"use client";

import { ChevronsLeftRight } from "lucide-react";
import { type ReactNode, useRef } from "react";

/** Where the line rests, in percent: between the two buttons of the card, which is 352 px wide at most and stands in the middle. */
export const restAt = (width: number) => ((Math.max(16, (width - 352) / 2) + 133) / width) * 100;

/**
 * The same card in plain Bootstrap, over the one with ui.css, with a line to drag between them. The drag starts anywhere on
 * the card, so the frames under it take no presses. A swipe up or down on a phone still scrolls the page.
 */
export function Compare({ on, split, glide, onSplit, old, children }: { on: boolean; split: number; glide: boolean; onSplit: (percent: number) => void; old: ReactNode; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const to = (v: number) => onSplit(Math.max(0, Math.min(100, v)));
  const follow = (x: number) => {
    const r = box.current!.getBoundingClientRect();
    to(((x - r.left) / r.width) * 100);
  };
  const stop = () => {
    dragging.current = false;
  };
  return (
    <div
      ref={box}
      className="bp-cmp"
      data-on={on || undefined}
      data-glide={glide || undefined}
      onPointerDown={(e) => {
        if (!on || e.button !== 0) return;
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        follow(e.clientX);
      }}
      onPointerMove={(e) => dragging.current && follow(e.clientX)}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      {children}
      {on && (
        <>
          <div className="bp-cmp-old" inert style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
            {old}
          </div>
          <div className="bp-cmp-line" style={{ left: `${split}%` }}>
            <button
              type="button"
              role="slider"
              aria-label="Bootstrap and Bootstrap+"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(split)}
              aria-valuetext={`${Math.round(split)}% Bootstrap`}
              onKeyDown={(e) => {
                const step = e.shiftKey ? 20 : 5;
                const next = { ArrowLeft: split - step, ArrowDown: split - step, ArrowRight: split + step, ArrowUp: split + step, Home: 0, End: 100 }[e.key];
                if (next === undefined) return;
                e.preventDefault();
                to(next);
              }}
            >
              <ChevronsLeftRight aria-hidden="true" />
            </button>
          </div>
          <span className="bp-cmp-name" data-off={split < 14 || undefined}>
            Bootstrap
          </span>
          <span className="bp-cmp-name" data-off={split > 86 || undefined}>
            Bootstrap+
          </span>
        </>
      )}
    </div>
  );
}
