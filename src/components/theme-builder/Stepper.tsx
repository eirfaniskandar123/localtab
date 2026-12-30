"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LOOKS, colorHex, colorNames, fontLabel, type UiSettings } from "@/lib/ui-theme/settings";

export const STEPS = ["Start", "Colour", "Buttons", "Text", "Shape", "Motion", "Export"] as const;
export type StepName = (typeof STEPS)[number];

const MOTION = { off: "Nothing moves", subtle: "Subtle", lively: "Lively" } as const;

/** What each step says now, below its name. */
function saysOf(s: UiSettings): Record<StepName, ReactNode> {
  const own = Object.keys(s.buttons).length;
  return {
    Start: "A theme or a file",
    Colour: (
      <span className="tb-dots">
        {colorNames(s).slice(0, 7).map((c) => (
          <i key={c} style={{ background: colorHex(s, c) }} />
        ))}
      </span>
    ),
    Buttons: own ? `${own} set by you` : "Automatic",
    Text: `${fontLabel(s)}, ${s.base}px`,
    Shape: `${LOOKS[s.look].label}, ${s.radius}px corners`,
    Motion: MOTION[s.motion],
    Export: "Your ui.css",
  };
}

/** The steps in a row, each with what you have chosen in it. The mark slides to the one you are on. */
export function Stepper({ step, onStep, settings, dimFrom }: { step: number; onStep: (n: number) => void; settings: UiSettings; /** Steps from here on are dimmed (after an update-only run). */ dimFrom?: number }) {
  const id = useId();
  const says = saysOf(settings);
  const list = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState<{ x: number; w: number } | null>(null);
  useEffect(() => {
    const ol = list.current!;
    const read = () => {
      const li = ol.children[step] as HTMLElement;
      setAt({ x: li.offsetLeft, w: li.offsetWidth });
    };
    read();
    const see = new ResizeObserver(read);
    see.observe(ol);
    return () => see.disconnect();
  }, [step]);
  return (
    <nav aria-label="Steps" className="tb-steps" style={at ? ({ "--x": `${at.x}px`, "--w": `${at.w}px` } as CSSProperties) : undefined}>
      <ol ref={list}>
        {STEPS.map((name, i) => (
          <li key={name}>
            <button type="button" aria-current={i === step ? "step" : undefined} aria-labelledby={`${id}${i}`} onClick={() => onStep(i)} data-dim={dimFrom !== undefined && i >= dimFrom ? "" : undefined}>
              <b id={`${id}${i}`}>{name}</b>
              <small>{says[name]}</small>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
