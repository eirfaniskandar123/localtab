"use client";

import { useRef, useState } from "react";
import { useShow } from "./motion";

/** The hairline above a part. It draws itself once, from the left, with a square where it meets the lines at the sides. */
export function Rule() {
  const line = useRef<HTMLDivElement>(null);
  const [wait, setWait] = useState(false);
  useShow(line, [[120, () => setWait(false)]], () => setWait(true));
  return <div ref={line} className="bp-rule" data-wait={wait || undefined} aria-hidden="true" />;
}
