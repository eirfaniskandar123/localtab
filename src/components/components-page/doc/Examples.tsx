"use client";

import { ChevronDown, Monitor, Smartphone, Tablet } from "lucide-react";
import { type CSSProperties, useMemo, useState } from "react";
import { CopyButton } from "@/components/ui-library/Code";
import { DEVICE_WIDTHS, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { ExampleBox } from "@/components/ui-library/DocExample";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import { type UiComponent, type UiExample, componentById } from "@/lib/ui-theme/components";
import { exampleCode } from "@/lib/ui-theme/example-code";
import { UI_VERSION, versionName } from "@/lib/ui-theme/versions";
import { Code } from "./Code";
import { useLib } from "./library";

type Width = "desktop" | "tablet" | "phone";
const WIDTHS = [
  ["desktop", "Desktop", Monitor],
  ["tablet", "Tablet", Tablet],
  ["phone", "Phone", Smartphone],
] as const;

/** The small examples, which stand two in a row. The rest have a row of their own. */
const SMALL: Record<string, string[]> = {
  button: ["colours", "colours-styles", "shades", "sizes", "icon-only", "loading", "block", "link"],
};
/** An example that is about the width of the screen starts on a phone. */
const ON_A_PHONE: Record<string, string> = { button: "responsive" };

function Example({ c, e }: { c: UiComponent; e: UiExample }) {
  const lib = useLib();
  const small = SMALL[c.id]?.includes(e.id);
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState<Width>(ON_A_PHONE[c.id] === e.id ? "phone" : "desktop");
  const code = useMemo(() => exampleCode(e, lib.lang), [e, lib.lang]);
  const lang = lib.lang === "blade" ? "Blade" : "HTML";
  const real = width === "desktop" ? undefined : DEVICE_WIDTHS[width];
  return (
    <>
      <section id={e.id} className="cx-ex" data-small={small || undefined} aria-labelledby={`${e.id}-h`}>
        {e.demo ? (
          <ExampleBox c={c} e={e} lib={lib} />
        ) : (
          <article aria-label={`${c.name}: ${e.title}`} className="cx-show" data-mode={lib.mode} data-device={real && ""} style={{ "--ground": lib.ground } as CSSProperties}>
            <DeviceFrame width={real} className="">
              {/* The links go nowhere: this isn't your site. */}
              <LazyFrame title={`Preview of ${c.name}: ${e.title}`} html={(e.preview ?? e.html).replace(/href="\/[^"]*"/g, 'href="#"')} theme={{ css: lib.exampleCss, mode: lib.mode, font: lib.font }} minHeight={e.minHeight ?? 96} />
            </DeviceFrame>
          </article>
        )}
        <div className="cx-say">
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
        </div>
        {!e.demo && (
          <div className="cx-do">
            <button type="button" aria-expanded={open} aria-controls={`${e.id}-code`} aria-label={`Code for ${e.title}`} onClick={() => setOpen(!open)}>
              Code
              <ChevronDown aria-hidden="true" />
            </button>
            {!open && <CopyButton text={code} label={`Copy ${lang} for ${e.title}`} className="cx-plain" />}
            {!small && (
              <div role="group" aria-label={`${e.title}: width`}>
                <span>{real ? `${real}px wide` : ""}</span>
                {WIDTHS.map(([w, name, Icon]) => (
                  <button key={w} type="button" aria-pressed={w === width} aria-label={`${name} width`} title={name} onClick={() => setWidth(w)}>
                    <Icon aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
      {/* It takes the whole row under the two examples: the grid is dense, so the next one still stands beside this one. */}
      {open && (
        <div className="cx-code">
          <Code id={`${e.id}-code`} name={`${e.title}, ${lang}`} code={code} copy={`Copy ${lang} for ${e.title}`} />
        </div>
      )}
    </>
  );
}

/** Every example of a component, on one sheet of cells that share their lines. */
export function Examples({ id }: { id: string }) {
  const c = componentById(id)!;
  return (
    <div className="cx-sheet">
      {c.examples.map((e) => (
        <Example key={e.id} c={c} e={e} />
      ))}
    </div>
  );
}
