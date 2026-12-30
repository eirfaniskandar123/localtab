"use client";

import { Ban, MousePointer2, Pointer, Scan, Zap } from "lucide-react";
import { useState } from "react";
import type { UiSettings } from "@/lib/ui-theme/settings";
import { Chip } from "./card/Chip";
import { ChipGroup } from "./card/ChipGroup";
import { Choice, Section } from "./card/Parts";
import { ThemeCard, type CardDetails } from "./card/ThemeCard";
import { Hint, Seg } from "./controls";
import type { Builder } from "./useBuilder";

const MOTIONS: [UiSettings["motion"], string, string][] = [
  ["off", "Off", "Nothing moves. Colours still change on hover and focus."],
  ["subtle", "Subtle", "Quick fades and small movements. Good for most apps."],
  ["lively", "Lively", "Springy presses, and cards and messages that settle into place."],
];
const HOVERS: [UiSettings["hover"], string, string][] = [["subtle", "Subtle", "A small change"], ["medium", "Medium", "Clear but calm"], ["strong", "Strong", "Hard to miss"]];
const PRESSES: [UiSettings["press"], string, string][] = [["none", "None", "Nothing moves"], ["slight", "Slight", "Presses in a little"], ["deep", "Deep", "Presses in more"]];
const DISABLED: [number, string, string][] = [[40, "Very faded", "Clearly switched off"], [55, "Faded", "Switched off, still readable"], [70, "A little", "Barely different"]];

/** Step 5. How things move and react, one row each. The preview shows every state at once while one of them is open. */
export function MotionCard({ b }: { b: Builder }) {
  const s = b.settings;
  const [sel, setSel] = useState<string | null>(null);
  const toggle = (k: string) => setSel(sel === k ? null : k);
  const list = <T extends string | number>(label: string, value: T, rows: [T, string, string][], set: (v: T) => void) => (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      {rows.map(([v, t, d]) => (
        <Choice key={String(v)} selected={value === v} onClick={() => set(v)} title={t} desc={d} />
      ))}
    </div>
  );

  let details: CardDetails | null = null;
  if (sel === "motion") {
    details = {
      key: sel,
      title: "Motion",
      sub: "How buttons and messages move. Point at a button in the preview to try it.",
      body: (
        <>
          {list("Motion", s.motion, MOTIONS, (motion) => b.update({ motion }))}
          <Hint>When someone&apos;s device asks for less motion, motion is turned off for them, always.</Hint>
        </>
      ),
    };
  } else if (sel === "hover") details = { key: sel, title: "Hover", sub: "How much a button changes under the mouse.", body: list("Hover", s.hover, HOVERS, (hover) => b.update({ hover })) };
  else if (sel === "press") details = { key: sel, title: "Pressed", sub: "How a button reacts while it is held down.", body: list("Pressed", s.press, PRESSES, (press) => b.update({ press })) };
  else if (sel === "focus") {
    details = {
      key: sel,
      title: "Focus ring",
      sub: "The outline that shows for keyboard users only.",
      body: (
        <>
          <Section title="Width">
            <Seg label="Ring width" full value={s.ring.width} options={[[1, "1px"], [2, "2px"], [3, "3px"], [4, "4px"]]} onChange={(width) => b.update({ ring: { ...s.ring, width } })} />
          </Section>
          <Section title="Colour">
            <Seg label="Ring colour" full value={s.ring.color} options={[["brand", "Primary"], ["match", "Button's"], ["text", "Text"]]} onChange={(color) => b.update({ ring: { ...s.ring, color } })} />
          </Section>
          <Section title="Gap">
            <Seg label="Ring gap" full value={s.ring.gap} options={[[0, "None"], [2, "2px"], [4, "4px"]]} onChange={(gap) => b.update({ ring: { ...s.ring, gap } })} />
          </Section>
        </>
      ),
    };
  } else if (sel === "disabled") details = { key: sel, title: "Disabled", sub: "How faded a switched-off control looks.", body: list("Disabled", s.disabled, DISABLED, (disabled) => b.update({ disabled })) };

  return (
    <ThemeCard label="Motion" lead="How things move and react. Try the buttons in the preview." details={details} onClose={() => setSel(null)}>
      <ChipGroup title="Movement">
        <Chip id="motion" label="Motion" value={MOTIONS.find((x) => x[0] === s.motion)?.[1]} lead={<Zap />} selected={sel === "motion"} onClick={() => toggle("motion")} />
      </ChipGroup>
      <ChipGroup title="How buttons react">
        <Chip id="hover" label="Hover" value={HOVERS.find((x) => x[0] === s.hover)?.[1]} lead={<MousePointer2 />} selected={sel === "hover"} onClick={() => toggle("hover")} />
        <Chip id="press" label="Pressed" value={PRESSES.find((x) => x[0] === s.press)?.[1]} lead={<Pointer />} selected={sel === "press"} onClick={() => toggle("press")} />
        <Chip id="focus" label="Focus ring" value={`${s.ring.width}px`} lead={<Scan />} selected={sel === "focus"} onClick={() => toggle("focus")} />
        <Chip id="disabled" label="Disabled" value={DISABLED.find((x) => x[0] === s.disabled)?.[1]} lead={<Ban />} selected={sel === "disabled"} onClick={() => toggle("disabled")} />
      </ChipGroup>
    </ThemeCard>
  );
}
