"use client";

import { type CSSProperties, useMemo, useState } from "react";
import { ScreenSwitch } from "@/components/ui/icon-switch";
import { DEVICE_WIDTHS, type Device, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import { componentById } from "@/lib/ui-theme/components";
import { exampleCode } from "@/lib/ui-theme/example-code";
import { Code } from "./Code";
import { MIDDLE, SMALL, noLinks } from "./examples-of";
import { useLib } from "./library";
import { CodeChoice, LookChoice } from "./ShowIn";

/** Buttons of which one is chosen: the one you click is, as your own script would do it. */
function choose(d: Document) {
  d.querySelectorAll<HTMLElement>("[role=group]").forEach((group) => {
    const all = [...group.querySelectorAll<HTMLElement>("[aria-pressed]")];
    for (const b of all) b.onclick = () => all.forEach((other) => other.setAttribute("aria-pressed", String(other === b)));
  });
}

/** A component with few options: its first example at the top of the page, with its code. */
export function FirstLook({ id }: { id: string }) {
  const c = componentById(id)!;
  const [e] = c.examples;
  const lib = useLib();
  const small = SMALL.includes(c.id);
  const [screen, setScreen] = useState<Device>("desktop");
  const [room, setRoom] = useState<number>();
  const real = screen === "desktop" ? undefined : DEVICE_WIDTHS[screen];
  const css = small ? `${lib.exampleCss}\n${MIDDLE}` : lib.exampleCss;
  const code = useMemo(() => exampleCode(e, lib.lang), [e, lib.lang]);
  return (
    <section id="preview" aria-label={`${c.name}: ${e.title}`} className="cx-try">
      <span id={e.id} className="cx-spot" />
      <div className="cx-card">
        <LookChoice>{!small && <ScreenSwitch value={screen} onPick={setScreen} px={real ?? room} className="cx-wide-only" />}</LookChoice>
        <div className="cx-show cx-first-show" data-mode={lib.mode} data-device={real && ""} style={{ "--ground": lib.ground } as CSSProperties}>
          <DeviceFrame width={real} className="" onRoom={setRoom}>
            <LazyFrame title={`Preview of ${c.name}: ${e.title}`} html={noLinks(e.preview ?? e.html)} theme={{ css, mode: lib.mode, font: lib.font }} minHeight={e.minHeight ?? 96} wire={choose} />
          </DeviceFrame>
        </div>
      </div>
      <Code name={<CodeChoice label="Code to show" />} code={code} copy={`Copy ${lib.lang === "blade" ? "Blade" : "HTML"} for ${e.title}`} />
      <p className="cx-first" dangerouslySetInnerHTML={{ __html: e.text }} />
    </section>
  );
}
