"use client";

import { type CSSProperties, useEffect, useMemo, useState } from "react";
import { ScreenSwitch } from "@/components/ui/icon-switch";
import { DEVICE_WIDTHS, type Device, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import { wireDataTable } from "@/components/ui-library/dataTableDemo";
import { LOOK, type TableLook, ordersCode } from "@/lib/ui-theme/components/data-table";
import { type Show, demoHtml } from "@/lib/ui-theme/data-table-demo";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { Code } from "./Code";
import { useLib } from "./library";
import { Option, Options, Pick } from "./Pick";
import { CodeChoice, LookChoice } from "./ShowIn";

/** The whole data table, working as it does on a page of your own, and the code for how it's laid out. */
export function TableStage() {
  const lib = useLib();
  const [look, setLook] = useState<TableLook>(LOOK);
  const [show, setShow] = useState<Show>("rows");
  const [screen, setScreen] = useState<Device>("desktop");
  // On a phone the table is as wide as the phone itself, and there is no width to pick.
  const [own, setOwn] = useState(false);
  useEffect(() => {
    const small = matchMedia("(max-width: 767.98px)");
    const read = () => setOwn(small.matches);
    read();
    small.addEventListener("change", read);
    return () => small.removeEventListener("change", read);
  }, []);
  const html = useMemo(() => demoHtml(look, show), [look, show]);
  const code = useMemo(() => ordersCode(look), [look]);
  const lang = lib.lang === "blade" ? "Blade" : "HTML";
  return (
    <section id="playground" aria-label="Try the data table" className="cx-try">
      <span id="orders" className="cx-spot" />
      <div className="cx-card cx-tryer">
        <Options>
          <Option name="On phones">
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
          </Option>
          <Option name="Rows">
            <Pick label="Rows" value={look.compact ? "compact" : "roomy"} onPick={(v) => setLook({ ...look, compact: v === "compact" })} options={[["roomy", "Roomy"], ["compact", "Compact"]]} />
          </Option>
          <Option name="Show" wide>
            <Pick label="Show" value={show} onPick={setShow} options={[["rows", "Orders"], ["loading", "Loading"], ["empty", "No orders"]]} />
          </Option>
        </Options>
        <LookChoice>
          <ScreenSwitch value={screen} onPick={setScreen} className="cx-wide-only" />
        </LookChoice>
        <div className="cx-table" data-mode={lib.mode} style={{ "--ground": lib.ground } as CSSProperties}>
          <DeviceFrame width={own ? undefined : DEVICE_WIDTHS[screen]} className="">
            <LazyFrame title="Preview of Data table: Orders" html={html} theme={{ css: lib.exampleCss, mode: lib.mode, font: lib.font }} minHeight={440} wire={wireDataTable} live />
          </DeviceFrame>
        </div>
      </div>
      <Code name={<CodeChoice label="Code to show" />} code={lib.lang === "blade" ? code.blade : formatHtml(code.html)} copy={`Copy the data table's ${lang}`} />
      <p className="cx-first">
        First time? Start with the short version in <a href="#setup">Add it to your project</a>.
      </p>
    </section>
  );
}
