"use client";

import { ChevronDown } from "lucide-react";
import { type CSSProperties, useMemo, useState } from "react";
import { CopyCode } from "@/components/ui-library/Code";
import { DEVICE_WIDTHS, type Device, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { ScreenSwitch } from "@/components/ui/icon-switch";
import { ExampleBox } from "@/components/ui-library/DocExample";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import { type UiComponent, type UiExample, componentById } from "@/lib/ui-theme/components";
import { exampleCode } from "@/lib/ui-theme/example-code";
import { UI_VERSION, versionName } from "@/lib/ui-theme/versions";
import { Code } from "./Code";
import { examplesOf } from "./examples-of";
import { useLib } from "./library";
import { CodeChoice } from "./ShowIn";

/** Components that are smaller than the page: their examples stand in the middle, and look the same at every width. */
const SMALL = ["button"];
/** An example that is about the width of the screen starts on a phone. */
const ON_A_PHONE: Record<string, string> = { button: "responsive" };
const MIDDLE = "body>.p-4{display:grid;justify-items:center;padding-block:36px!important}body>.p-4>*{max-width:100%}body>.p-4>.d-grid{width:min(100%,300px)}body>.p-4>.d-flex{justify-content:center}";

function Example({ c, e }: { c: UiComponent; e: UiExample }) {
  const lib = useLib();
  const aboutWidth = ON_A_PHONE[c.id] === e.id;
  const small = SMALL.includes(c.id);
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState<Device>(aboutWidth ? "phone" : "desktop");
  const code = useMemo(() => exampleCode(e, lib.lang), [e, lib.lang]);
  const copy = `Copy ${lib.lang === "blade" ? "Blade" : "HTML"} for ${e.title}`;
  const css = small ? `${lib.exampleCss}\n${MIDDLE}` : lib.exampleCss;
  // Shrunk to fit, a wide example is hard to read. On a desktop it fills the column, unless it is about the width.
  const [room, setRoom] = useState<number>();
  const real = width === "desktop" && !aboutWidth ? undefined : DEVICE_WIDTHS[width];
  return (
    <section id={e.id} className="cx-ex" aria-labelledby={`${e.id}-h`}>
      <h3 id={`${e.id}-h`}>
        {e.title}
        {e.since === UI_VERSION && <em>New in {versionName(UI_VERSION)}</em>}
      </h3>
      <p dangerouslySetInnerHTML={{ __html: e.text }} />
      {e.since && lib.fileVersion !== null && lib.fileVersion < e.since && (
        <p>
          Needs ui.css {versionName(e.since)} or later. Your file is {versionName(lib.fileVersion)}; the preview shows it with the updated file.
        </p>
      )}
      {e.demo ? (
        <ExampleBox c={c} e={e} lib={lib} />
      ) : (
        <div className="cx-card">
          <article aria-label={`${c.name}: ${e.title}`} className="cx-show" data-mode={lib.mode} data-device={real && ""} style={{ "--ground": lib.ground } as CSSProperties}>
            <DeviceFrame width={real} className="" onRoom={setRoom}>
              {/* The links go nowhere: this isn't your site. */}
              <LazyFrame title={`Preview of ${c.name}: ${e.title}`} html={(e.preview ?? e.html).replace(/href="\/[^"]*"/g, 'href="#"')} theme={{ css, mode: lib.mode, font: lib.font }} minHeight={e.minHeight ?? 96} />
            </DeviceFrame>
          </article>
          <div className="cx-do">
            <button type="button" aria-expanded={open} aria-controls={`${e.id}-code`} aria-label={`Code for ${e.title}`} onClick={() => setOpen(!open)}>
              Code
              <ChevronDown aria-hidden="true" />
            </button>
            {!open && <CopyCode text={code} label={copy} className="cx-plain" />}
            {(!small || aboutWidth) && (
              <ScreenSwitch label={`${e.title}: width`} value={width} onPick={setWidth} px={real ?? room} className="cx-screens" />
            )}
          </div>
          {open && <Code id={`${e.id}-code`} name={<CodeChoice label={`${e.title}: HTML or Blade`} />} code={code} copy={copy} />}
        </div>
      )}
    </section>
  );
}

/** Every example of a component, one after another: what it is for, the real thing, and its code. */
export function Examples({ id }: { id: string }) {
  const c = componentById(id)!;
  return (
    <div className="cx-exs">
      {examplesOf(c).map((e) => (
        <Example key={e.id} c={c} e={e} />
      ))}
    </div>
  );
}
