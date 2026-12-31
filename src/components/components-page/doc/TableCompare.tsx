"use client";

import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { useShow } from "@/components/bootstrap/motion";
import { BootstrapFrame } from "@/components/ui-library/BootstrapFrame";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import { DT_PHONE, DT_WIDE } from "@/lib/ui-theme/datatables-preview";
import { Code } from "./Code";
import { useLib } from "./library";
import { Option, Options, Pick } from "./Pick";
import { useHands } from "./Sheet";
import { LookChoice } from "./ShowIn";

/** DataTables' own Bootstrap 5 CSS (and Responsive's), copied from the npm packages by scripts/copy-vendor.mjs. */
const DT_CSS = ["/vendor/datatables/datatables.bootstrap5.min.css"];

const codeOf = (on: boolean, rows: string) => {
  const table = `<table id="orders" class="table${rows === "striped" ? " table-striped" : ""}" style="width: 100%">\n  …\n</table>`;
  return `${on ? `<div class="ui-datatables">\n${table.replace(/^/gm, "  ")}\n</div>` : table}\n\n<script>\n  new DataTable('#orders', { responsive: true });\n</script>`;
};

/** The same table with the class and without it. */
export function TableCompare() {
  const lib = useLib();
  const [on, setOn] = useState(true);
  const [rows, setRows] = useState("striped");
  const now = useRef({ on, rows });
  now.current = { on, rows };
  const doc = useRef<Document | null>(null);
  // Only the classes change, so the table stays where it is and one look takes the place of the other.
  const dress = useCallback(() => {
    doc.current?.querySelector("[data-spot]")?.classList.toggle("ui-datatables", now.current.on);
    doc.current?.querySelector("table")?.classList.toggle("table-striped", now.current.rows === "striped");
  }, []);
  const hands = useHands();
  const wire = useCallback(
    (d: Document) => {
      doc.current = d;
      hands.watch(d);
      dress();
    },
    [dress, hands],
  );
  useEffect(dress, [dress, on, rows]);
  const all = useRef<HTMLElement>(null);
  const display = useRef<HTMLDivElement>(null);
  useShow(all, hands.unless([[1200, () => setOn(false)], [3000, () => setOn(true)]]), undefined, display);
  return (
    <section id="look" ref={all} aria-label="How it looks" className="cx-try">
      <div className="cx-card cx-tryer">
        <Options>
          <Option name="Your page">
            <Pick label="Your page" value={on ? "on" : "off"} options={[["off", "Without the class"], ["on", "With ui-datatables"]]} onPick={(v) => setOn(v === "on")} />
          </Option>
          <Option name="Rows">
            <Pick label="Rows" value={rows} options={[["striped", "Striped"], ["lines", "Lines"]]} onPick={setRows} />
          </Option>
        </Options>
        <LookChoice />
        <div ref={display} className="cx-table" data-mode={lib.mode} style={{ "--ground": lib.ground } as CSSProperties}>
          <BootstrapFrame live fit title="Preview of DataTables with ui.css" body={`<div class="p-4"><div data-spot class="ui-datatables">${DT_WIDE}</div></div>`} themeCss={lib.exampleCss} mode={lib.mode} font={lib.font} minHeight={420} stylesheets={DT_CSS} wire={wire} />
        </div>
        <p className="cx-said">These are the first rows of a real DataTables 2 table, sorted by customer. It is a picture, so its buttons do nothing here.</p>
      </div>
      <Code name={<span className="cx-name">HTML</span>} code={codeOf(on, rows)} copy="Copy the DataTables example" marks />
    </section>
  );
}

/** The table on a phone, with its first row open. */
export function TableOnPhone() {
  const lib = useLib();
  return (
    <div className="cx-card">
      <div className="cx-show" data-mode={lib.mode} data-device="" style={{ "--ground": lib.ground } as CSSProperties}>
        <div className="cx-phone">
          <div>
            <LazyFrame title="Preview of DataTables on a phone" html={`<div class="ui-datatables">${DT_PHONE}</div>`} theme={{ css: lib.exampleCss, mode: lib.mode, font: lib.font }} minHeight={480} stylesheets={DT_CSS} live />
          </div>
        </div>
      </div>
    </div>
  );
}
