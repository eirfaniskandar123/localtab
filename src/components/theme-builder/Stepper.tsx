"use client";

import { useId, type ReactNode } from "react";
import { LOOKS, colorHex, colorNames, fontLabel, type UiSettings } from "@/lib/ui-theme/settings";

export const STEPS = ["Start", "Colour", "Text", "Shape", "Motion", "Export"] as const;

const MOTION = { off: "Nothing moves", subtle: "Subtle", lively: "Lively" } as const;

/** What each step says now, below its name. */
function saysOf(s: UiSettings): Record<(typeof STEPS)[number], ReactNode> {
  return {
    Start: "A theme or a file",
    Colour: (
      <span className="tb-dots">
        {colorNames(s).slice(0, 7).map((c) => (
          <i key={c} style={{ background: colorHex(s, c) }} />
        ))}
      </span>
    ),
    Text: `${fontLabel(s)}, ${s.base}px`,
    Shape: `${LOOKS[s.look].label}, ${s.radius}px corners`,
    Motion: MOTION[s.motion],
    Export: "Your ui.css",
  };
}

/** The six steps, each with what you have chosen in it. At the left on a wide screen, a row above the rest on a small one. */
export function Stepper({ step, onStep, settings, dimFrom }: { step: number; onStep: (n: number) => void; settings: UiSettings; /** Steps from here on are dimmed (after an update-only run). */ dimFrom?: number }) {
  const id = useId();
  const says = saysOf(settings);
  return (
    <nav aria-label="Steps" className="tb-steps">
      <ol>
        {STEPS.map((name, i) => (
          <li key={name}>
            <button type="button" aria-current={i === step ? "step" : undefined} aria-labelledby={`${id}${i}`} onClick={() => onStep(i)} data-dim={dimFrom !== undefined && i >= dimFrom ? "" : undefined}>
              <i aria-hidden="true">{i + 1}</i>
              <span>
                <b id={`${id}${i}`}>{name}</b>
                <small>{says[name]}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
