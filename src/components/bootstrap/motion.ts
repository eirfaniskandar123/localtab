"use client";

import { type RefObject, useEffect, useRef } from "react";

/** Someone who asks for less motion gets every example in its final state. */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Shows a part at work once, when most of it is on the screen. `wait` puts it in its starting state, only while nobody can
 * see it. A click or a key in the part ends the show, so it never works against the person. `at` is the piece to wait for, when
 * only that one moves.
 */
export function useShow(ref: RefObject<HTMLElement | null>, steps: [ms: number, () => void][], wait?: () => void, at: RefObject<HTMLElement | null> = ref) {
  const latest = useRef({ steps, wait });
  latest.current = { steps, wait };
  useEffect(() => {
    const el = ref.current!;
    if (calm()) return;
    let timers: number[] = [];
    let waiting = false;
    const end = () => {
      stop();
      if (waiting || timers.length) latest.current.steps.at(-1)![1]();
    };
    const see = new IntersectionObserver(
      (es) => {
        // Most of it is on the screen, or as much as fits on a phone.
        if (!es.some((e) => e.isIntersecting && e.intersectionRect.height >= Math.min(e.boundingClientRect.height * 0.7, innerHeight * 0.5))) return;
        see.disconnect();
        const { steps } = latest.current;
        timers = steps.map(([ms], i) =>
          window.setTimeout(() => {
            latest.current.steps[i][1]();
            if (i === steps.length - 1) stop();
          }, ms),
        );
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    const stop = () => {
      see.disconnect();
      timers.forEach(clearTimeout);
      el.removeEventListener("pointerdown", end, true);
      el.removeEventListener("keydown", end, true);
    };
    if (latest.current.wait && el.getBoundingClientRect().top > innerHeight) {
      waiting = true;
      latest.current.wait();
    }
    see.observe(at.current!);
    el.addEventListener("pointerdown", end, true);
    el.addEventListener("keydown", end, true);
    return stop;
  }, [ref, at]);
}

/** The bars of a chart grow from their base line, one after another. */
export function growBars(d: Document) {
  d.querySelectorAll<SVGPathElement>(".ui-chart-plot path").forEach((bar, i) => {
    bar.style.transformBox = "fill-box";
    bar.style.transformOrigin = "bottom";
    bar.animate([{ transform: "scaleY(0)" }, { transform: "none" }], { duration: 620, delay: i * 38, fill: "backwards", easing: EASE });
  });
}

/** The cards glide to their new places when the width of the page moves them to another row. */
export function glideCards(d: Document) {
  const cards = [...d.querySelectorAll<HTMLElement>(".row > *")];
  const places = () => cards.map((c) => [c.offsetLeft, c.offsetTop]);
  let was = places();
  new ResizeObserver(() => {
    const now = places();
    cards.forEach((c, i) => {
      const [x, y] = [was[i][0] - now[i][0], was[i][1] - now[i][1]];
      if (y && !calm()) c.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], { duration: 520, easing: EASE });
    });
    was = now;
  }).observe(d.body);
}

/** The rows of a table come in one after another when a search, a filter or a page changes them. */
export function dealRows(d: Document) {
  const body = d.querySelector("#orders tbody");
  if (!body) return;
  new MutationObserver((all) => {
    if (calm() || !all.some((m) => m.addedNodes.length)) return;
    [...body.children].forEach((row, i) => row.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 240, delay: i * 28, fill: "backwards", easing: EASE }));
  }).observe(body, { childList: true });
}
