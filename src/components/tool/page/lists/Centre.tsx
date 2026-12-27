"use client";

import { useEffect, useRef } from "react";

/** Brings the open tool into the middle of a list that scrolls, also when the list turns from a column into a row. */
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
    place();
    let row = list.scrollWidth > list.clientWidth;
    const turn = () => {
      const now = list.scrollWidth > list.clientWidth;
      if (now !== row) place();
      row = now;
    };
    addEventListener("resize", turn);
    return () => removeEventListener("resize", turn);
  }, []);
  return <i ref={spot} hidden />;
}
