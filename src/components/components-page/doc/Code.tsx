"use client";

import { type ReactNode, useEffect, useMemo, useRef } from "react";
import { CopyCode, highlight } from "@/components/ui-library/Code";
import { useInFolder } from "@/components/ui-library/folder";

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

const BREAK = "<span hidden>\n</span>";
const trimmed = (s: string) => s.split("\n").map((l) => l.trim());
/** Each line says whether it is yours already, what to add, or what it replaces. */
function sides(html: string, code: string, add: string, gone: string) {
  const [plus, minus, lines] = [trimmed(add), trimmed(gone), trimmed(code)];
  // The lines to add are one piece. A line of your own can read the same as one of them, like </li>.
  const at = lines.findIndex((_, i) => plus.every((p, k) => lines[i + k] === p));
  const isNew = (i: number) => (at < 0 ? plus.includes(lines[i]) : i >= at && i < at + plus.length);
  return html
    .split(BREAK)
    .map((l, i) => l.replace("<span ", `<span data-line="${lines[i] && isNew(i) ? "add" : lines[i] && minus.includes(lines[i]) ? "gone" : "yours"}" `))
    .join(BREAK);
}

/** Code on a dark ground, in light mode too. */
export function Code({
  name,
  code: raw,
  copy,
  id,
  marks,
  add,
  gone,
  children,
}: {
  name: ReactNode;
  code: string;
  copy: string;
  id?: string;
  marks?: boolean;
  /** The lines to add to a file people have already. Only these are copied. */
  add?: string;
  /** The lines they take the place of. */
  gone?: string;
  /** Between the name and the code. */
  children?: ReactNode;
}) {
  const mine = useInFolder();
  const code = mine(raw);
  const was = useRef(code);
  const html = useMemo(() => {
    const before = words(was.current);
    const lit = short(mark(highlight(code), marks ? words(code).filter((w) => !before.includes(w)) : []));
    return add === undefined ? lit : sides(lit, code, mine(add), gone ?? "");
  }, [code, marks, add, gone, mine]);
  useEffect(() => {
    was.current = code;
  }, [code]);
  return (
    <div className="cx-win" id={id}>
      <div className="cx-win-top">
        <div>{name}</div>
        <CopyCode text={add ?? raw} label={copy} className="cx-copy" />
      </div>
      {children}
      {/* Long code scrolls in its own box, so the keyboard has to reach it. */}
      <pre tabIndex={code.length > 900 ? 0 : undefined}>
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
    </div>
  );
}
