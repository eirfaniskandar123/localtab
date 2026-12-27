"use client";

import { useEffect, useRef } from "react";

/** Keeps the open tool in the middle of a list that scrolls, also when the list takes another shape. */
export function Centre() {
  const spot = useRef<HTMLElement>(null);
  useEffect(() => {
    const list = spot.current!.parentElement!;
    const place = () => {
      const on = list.querySelector<HTMLElement>("[aria-current]")!;
      const [a, b] = [on.getBoundingClientRect(), list.getBoundingClientRect()];
      list.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2;
      list.scrollTop += a.top + a.height / 2 - b.top - b.height / 2;
    };
    const size = new ResizeObserver(place);
    size.observe(list);
    return () => size.disconnect();
  }, []);
  return <i ref={spot} hidden />;
}
