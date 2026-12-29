"use client";

import { useEffect, useState } from "react";
import { DEVICE_WIDTHS, type Device, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { Segmented } from "@/components/ui/segmented";
import { CodeWindow } from "./CodeWindow";
import { LiveFrame } from "./LiveFrame";
import { LookPicker, useLook } from "./look";

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

/** One line of code under an example. */
const Line = ({ children }: { children: string }) => (
  <p className="bp-line-of-code">
    <code>{children}</code>
  </p>
);

export function ScreenDemo({ html }: { html: string }) {
  const [device, setDevice] = useState<Device>("tablet");
  // On a phone it starts with the width that fits.
  useEffect(() => {
    if (matchMedia("(max-width: 760px)").matches) setDevice("phone");
  }, []);
  return (
    <>
      <div className="bp-tools">
        <Segmented
          label="Screen width"
          value={device}
          onChange={setDevice}
          options={[
            { value: "phone", label: "Phone" },
            { value: "tablet", label: "Tablet" },
            { value: "desktop", label: "Desktop" },
          ]}
        />
        <span>{DEVICE_WIDTHS[device]} px wide</span>
      </div>
      <div className="bp-device">
        <DeviceFrame width={DEVICE_WIDTHS[device]} className="overflow-hidden rounded-xl ring-1 ring-border">
          <LiveFrame title="An orders page at the chosen width" html={html} minHeight={330} />
        </DeviceFrame>
      </div>
      <Line>{'<div class="col-md-6 col-xl-3">'}</Line>
    </>
  );
}

/** The looks, and the lines of ui.css that make them. */
export function LookDemo({ below }: { below?: boolean }) {
  const { look } = useLook();
  const picker = (
    <div className="bp-tools">
      <LookPicker label="Look" />
    </div>
  );
  return (
    <>
      {!below && picker}
      <CodeWindow file="css/ui.css" code={`:root {\n${look.vars.map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}`} />
      {below && picker}
    </>
  );
}

export function ShadesDemo({ ramps }: { ramps: { name: string; shades: string[] }[] }) {
  const { look } = useLook();
  return (
    <>
      <div className="bp-shades" role="img" aria-label="Six colours in eleven shades each, from 50 to 950">
        <span />
        {SHADES.map((s) => (
          <small key={s}>{s}</small>
        ))}
        {[{ name: "primary", shades: look.ramp }, ...ramps].map((r) => (
          <div key={r.name} className="contents">
            <b>{r.name}</b>
            {r.shades.map((hex, i) => (
              <i key={i} style={{ background: hex }} />
            ))}
          </div>
        ))}
      </div>
      <Line>{'<div class="ui-bg-primary-100 ui-text-primary-800">'}</Line>
    </>
  );
}

export function DarkDemo({ html }: { html: string }) {
  const { dark } = useLook();
  const [picked, setMode] = useState<"light" | "dark" | null>(null);
  // It starts as the opposite of the page around it.
  const mode = picked ?? (dark ? "light" : "dark");
  return (
    <>
      <div className="bp-tools">
        <Segmented
          label="Light or dark"
          value={mode}
          onChange={setMode}
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
        />
      </div>
      <LiveFrame title="A report card in light or dark" html={html} dark={mode === "dark"} fit={false} minHeight={360} />
      <Line>{`<html data-bs-theme="${mode}">`}</Line>
    </>
  );
}

export const FormDemo = ({ html }: { html: string }) => (
  <>
    <LiveFrame title="A form with a date, a status and a price" html={html} minHeight={496} />
    <Line>{'<input type="date" class="ui-input" data-ui-date>'}</Line>
  </>
);

export function ChartDemo({ html }: { html: string }) {
  const [view, setView] = useState<"table" | "chart">("chart");
  const chart = view === "chart";
  return (
    <>
      <div className="bp-tools">
        <Segmented
          label="Show"
          value={view}
          onChange={setView}
          options={[
            { value: "table", label: "The table you write" },
            { value: "chart", label: "The chart you get" },
          ]}
        />
      </div>
      <LiveFrame title="Orders by day" html={chart ? html : html.replace(' data-ui-chart="column"', "")} minHeight={420} plain />
      <Line>{chart ? '<table class="ui-table" data-ui-chart="column">' : '<table class="ui-table">'}</Line>
    </>
  );
}

export const LangDemo = ({ html, blade }: { html: string; blade: string }) => (
  <>
    <CodeWindow file="order.blade.php" code={blade} copy="Copy the Blade code" />
    <CodeWindow file="order.html" code={html} copy="Copy the HTML code" />
  </>
);

export const TableDemo = () => <LiveFrame title="A table of orders with search, filters and pages" html={{ table: "columns" }} minHeight={480} plain />;
