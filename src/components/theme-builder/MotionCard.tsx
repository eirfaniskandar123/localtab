"use client";

import { useMemo } from "react";
import type { UiSettings } from "@/lib/ui-theme/settings";
import { Example } from "./Example";
import { Step } from "./parts";
import type { Builder } from "./useBuilder";
import { useSheet } from "./view";

const MOTIONS: [UiSettings["motion"], string, string][] = [
  ["off", "Off", "Nothing moves. Colours still change under the mouse."],
  ["subtle", "Subtle", "Quick fades and small movements. Good for most apps."],
  ["lively", "Lively", "Springy buttons, and messages that settle into place."],
];
const SAVED = '<div class="ui-alert ui-alert-success"><div class="ui-alert-body">Order saved</div></div>';
const DEMO = `<div style="display:grid;gap:14px;align-content:center;justify-items:center;height:100%;min-height:172px;padding:20px"><button type="button" class="ui-btn">Save order</button><div class="slot" style="width:100%;max-width:260px;min-height:58px">${SAVED}</div></div>`;

/** Presses the button and brings the message in: three times when it opens, and once more when you point at it. */
function play(ground: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const button = ground.querySelector(".ui-btn")!;
  const slot = ground.querySelector(".slot")!;
  const tile = (ground.getRootNode() as ShadowRoot).host.closest("button");
  let left = 3;
  let timer = 0;
  const run = () => {
    clearTimeout(timer);
    left--;
    slot.replaceChildren();
    button.classList.add("is-hover", "is-active");
    timer = window.setTimeout(() => {
      button.classList.remove("is-active");
      slot.innerHTML = SAVED;
      timer = window.setTimeout(() => {
        button.classList.remove("is-hover");
        if (left > 0) timer = window.setTimeout(run, 1300);
      }, 600);
    }, 320);
  };
  const again = () => {
    if (left > 0) return;
    left = 1;
    run();
  };
  timer = window.setTimeout(run, 500);
  tile?.addEventListener("pointerenter", again);
  tile?.addEventListener("click", again);
  return () => {
    clearTimeout(timer);
    tile?.removeEventListener("pointerenter", again);
    tile?.removeEventListener("click", again);
  };
}

function Way({ id, name, note, b, shown }: { id: UiSettings["motion"]; name: string; note: string; b: Builder; shown: UiSettings }) {
  const s = useMemo(() => ({ ...shown, motion: id }), [shown, id]);
  return (
    <button type="button" aria-pressed={b.settings.motion === id} onClick={() => b.update({ motion: id })}>
      <Example html={DEMO} sheet={useSheet(s)} wire={play} />
      <b>{name}</b>
      <small>{note}</small>
    </button>
  );
}

/** Step 6. How much things move. */
export function MotionCard({ b, shown }: { b: Builder; shown: UiSettings }) {
  return (
    <Step label="Motion" lead="How buttons and messages move. Each one below plays by itself.">
      <div className="tb-looks" data-three="" role="group" aria-label="Motion">
        {MOTIONS.map(([id, name, note]) => (
          <Way key={id} id={id} name={name} note={note} b={b} shown={shown} />
        ))}
      </div>
      <p className="tb-under">When someone&apos;s device asks for less motion, nothing moves for them.</p>
    </Step>
  );
}
