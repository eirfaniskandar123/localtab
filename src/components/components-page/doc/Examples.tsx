"use client";

import { ChevronDown } from "lucide-react";
import { type CSSProperties, useCallback, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { CopyCode } from "@/components/ui-library/Code";
import { DEVICE_WIDTHS, type Device, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { ScreenSwitch } from "@/components/ui/icon-switch";
import { ExampleBox } from "@/components/ui-library/DocExample";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import { type UiComponent, type UiExample, componentById } from "@/lib/ui-theme/components";
import { exampleCode } from "@/lib/ui-theme/example-code";
import { UI_VERSION, versionName } from "@/lib/ui-theme/versions";
import { Code } from "./Code";
import { examplesOf, layoutOf, noLinks } from "./examples-of";
import { useLib } from "./library";
import { CodeChoice } from "./ShowIn";

/** An example that is about the width of the screen starts on a phone. */
const ON_A_PHONE = ["button/responsive", "table/cards", "table/scroll", "table/columns"];

function Example({ c, e }: { c: UiComponent; e: UiExample }) {
  const lib = useLib();
  const aboutWidth = ON_A_PHONE.includes(`${c.id}/${e.id}`);
  const { css: layout, screens } = layoutOf(c, e);
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState<Device>(aboutWidth ? "phone" : "desktop");
  const code = useMemo(() => exampleCode(e, lib.lang), [e, lib.lang]);
  const copy = `Copy ${lib.lang === "blade" ? "Blade" : "HTML"} for ${e.title}`;
  const css = `${lib.exampleCss}\n${layout}`;
  // Shrunk to fit, a wide example is hard to read. On a desktop it fills the column, unless it is about the width.
  const [px, setPx] = useState<number>();
  // A field with a list or a calendar is as tall as the field. The first click or Tab makes room below it, before it opens:
  // it looks for that room to choose between opening down and up. Not a touch: a finger that scrolls past touches it too.
  const [used, setUsed] = useState(c.group !== "forms");
  const wire = useCallback((d: Document) => {
    const use = () => {
      if (!d.querySelector("[aria-haspopup]")) return;
      flushSync(() => setUsed(true));
      // Reading the size makes the browser give the frame its new height now, not at the next picture.
      void d.defaultView?.frameElement?.getBoundingClientRect();
    };
    for (const type of ["click", "focusin"]) d.addEventListener(type, use, { capture: true, once: true });
  }, []);
  // The field stands lower here than in the small frame its room was measured in.
  const room = c.group !== "forms" ? e.minHeight : used && e.minHeight ? e.minHeight + 76 : undefined;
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
            <DeviceFrame width={real} className="" onRoom={setPx}>
              <LazyFrame title={`Preview of ${c.name}: ${e.title}`} html={noLinks(aboutWidth ? e.html : (e.preview ?? e.html))} theme={{ css, mode: lib.mode, font: lib.font }} minHeight={room ?? 96} wire={wire} live />
            </DeviceFrame>
          </article>
          <div className="cx-do">
            <button type="button" aria-expanded={open} aria-controls={`${e.id}-code`} aria-label={`Code for ${e.title}`} onClick={() => setOpen(!open)}>
              Code
              <ChevronDown aria-hidden="true" />
            </button>
            {!open && <CopyCode text={code} label={copy} className="cx-plain" />}
            {(screens || aboutWidth) && (
              <ScreenSwitch label={`${e.title}: width`} value={width} onPick={setWidth} px={real ?? px} className="cx-screens" />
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
