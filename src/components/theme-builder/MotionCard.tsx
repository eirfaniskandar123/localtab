"use client";

import type { UiSettings } from "@/lib/ui-theme/settings";
import { Choice } from "./card/Parts";
import { ThemeCard } from "./card/ThemeCard";
import { Hint } from "./controls";
import type { Builder } from "./useBuilder";

const MOTIONS: [UiSettings["motion"], string, string][] = [
  ["off", "Off", "Nothing moves. Colours still change on hover and focus."],
  ["subtle", "Subtle", "Quick fades and small movements. Good for most apps."],
  ["lively", "Lively", "Springy presses, and cards and messages that settle into place."],
];

/** Step 6. How much things move. */
export function MotionCard({ b }: { b: Builder }) {
  return (
    <ThemeCard label="Motion" lead="How buttons and messages move. Press the buttons on the page to try it." details={null} onClose={() => undefined}>
      <div className="tb-plain">
        <div role="group" aria-label="Motion">
          {MOTIONS.map(([v, t, d]) => (
            <Choice key={v} selected={b.settings.motion === v} onClick={() => b.update({ motion: v })} title={t} desc={d} />
          ))}
        </div>
        <Hint>When someone&apos;s device asks for less motion, motion is turned off for them, always.</Hint>
      </div>
    </ThemeCard>
  );
}
