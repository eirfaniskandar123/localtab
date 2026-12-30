"use client";

import { type ReactNode, useEffect, useMemo, useRef } from "react";
import { CopyButton, highlight } from "@/components/ui-library/Code";

const words = (s: string) => s.split(/[\s"=<>]+/).filter((w) => w && w.length < 40);

/** The words that weren't in the code before are marked, so people see what their choice changed. */
function mark(html: string, fresh: string[]) {
  if (!fresh.length) return html;
  const left = new Set(fresh);
  return html
    .split(/(<[^>]+>)/)
    .map((part) => (part.startsWith("<") ? part : part.replace(/[^\s"=]+/g, (w) => (left.delete(w) ? `<em>${w}</em>` : w))))
    .join("");
}

/** The drawing of an icon is one long value. It's cut short on the screen, but it's all there to select or copy. */
const short = (html: string) => html.replace(/(>d<\/span>=<span class=")/g, "$1cx-long ");

/** Code on a dark ground, in light mode too. */
export function Code({ name, code, copy, id, marks }: { name: ReactNode; code: string; copy: string; id?: string; marks?: boolean }) {
  const was = useRef(code);
  const html = useMemo(() => {
    const before = words(was.current);
    return short(mark(highlight(code), marks ? words(code).filter((w) => !before.includes(w)) : []));
  }, [code, marks]);
  useEffect(() => {
    was.current = code;
  }, [code]);
  return (
    <div className="cx-win" id={id}>
      <div className="cx-win-top">
        <div>{name}</div>
        <CopyButton text={code} label={copy} className="cx-copy" />
      </div>
      <pre>
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
    </div>
  );
}
