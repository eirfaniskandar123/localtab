"use client";

import { useMemo, useState } from "react";
import { DEVICE_WIDTHS, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import { wireDataTable } from "@/components/ui-library/dataTableDemo";
import { LOOK, type TableLook, ordersCode } from "@/lib/ui-theme/components/data-table";
import { type Show, demoHtml } from "@/lib/ui-theme/data-table-demo";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { Code } from "./Code";
import { useLib } from "./library";
import { Pick } from "./Pick";
import { CodeChoice, LookChoice } from "./ShowIn";

type Screen = "desktop" | "tablet" | "phone";

/** The whole data table, working as it does on a page of your own, and the code for how it's laid out. */
export function TableStage() {
  const lib = useLib();
  const [look, setLook] = useState<TableLook>(LOOK);
  const [show, setShow] = useState<Show>("rows");
  const [screen, setScreen] = useState<Screen>("desktop");
  const html = useMemo(() => demoHtml(look, show), [look, show]);
  const code = useMemo(() => ordersCode(look), [look]);
  const lang = lib.lang === "blade" ? "Blade" : "HTML";
  return (
    <section id="playground" aria-label="Try the data table" className="cx-try">
      <span id="orders" className="cx-spot" />
      <div className="cx-card cx-tryer">
        <LookChoice />
        <div className="cx-table" data-mode={lib.mode} data-device={screen === "desktop" ? undefined : ""} style={{ backgroundColor: lib.ground }}>
          <DeviceFrame width={screen === "desktop" ? undefined : DEVICE_WIDTHS[screen]} className="">
            <LazyFrame title="Preview of Data table: Orders" html={html} theme={{ css: lib.exampleCss, mode: lib.mode, font: lib.font }} minHeight={440} wire={wireDataTable} />
          </DeviceFrame>
        </div>
        <dl className="cx-choices">
          <div className="cx-wide-only">
            <dt>Screen</dt>
            <dd>
              <Pick label="Screen" value={screen} onPick={setScreen} options={[["desktop", "Desktop"], ["tablet", "Tablet"], ["phone", "Phone"]]} />
            </dd>
          </div>
          <div>
            <dt>On phones</dt>
            <dd>
              <Pick
                label="On phones"
                value={look.mobile}
                onPick={(mobile) => {
                  setLook({ ...look, mobile });
                  // The three look the same on a wide screen. A phone is already that narrow.
                  if (matchMedia("(min-width: 768px)").matches) setScreen("phone");
                }}
                options={[["cards", "Cards"], ["scroll", "Scroll"], ["columns", "Fewer columns"]]}
              />
            </dd>
          </div>
          <div>
            <dt>Rows</dt>
            <dd>
              <Pick label="Rows" value={look.compact ? "compact" : "roomy"} onPick={(v) => setLook({ ...look, compact: v === "compact" })} options={[["roomy", "Roomy"], ["compact", "Compact"]]} />
            </dd>
          </div>
          <div>
            <dt>Show</dt>
            <dd>
              <Pick label="Show" value={show} onPick={setShow} options={[["rows", "Orders"], ["loading", "Loading"], ["empty", "No orders"]]} />
            </dd>
          </div>
        </dl>
      </div>
      <Code name={<CodeChoice label="Code to show" />} code={lib.lang === "blade" ? code.blade : formatHtml(code.html)} copy={`Copy the data table's ${lang}`} />
      <p className="cx-first">
        First time? Start with the short version in <a href="#setup">Add it to your project</a>.
      </p>
    </section>
  );
}
