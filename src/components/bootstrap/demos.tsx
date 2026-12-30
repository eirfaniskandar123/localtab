"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { DEVICE_WIDTHS, type Device, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { Segmented } from "@/components/ui/segmented";
import { CodeWindow } from "./CodeWindow";
import { LiveFrame } from "./LiveFrame";
import { LookPicker, useLook } from "./look";
import { calm, dealRows, glideCards, growBars, useShow } from "./motion";

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

/** One line of code under an example. */
const Line = ({ children }: { children: string }) => (
  <p className="bp-line-of-code">
    {/* A new line of code lights up. */}
    <code key={children}>{children}</code>
  </p>
);

/** How tall the orders page is at each width, so its room is there before it is drawn. */
const ROOM: Record<Device, number> = { phone: 780, tablet: 438, desktop: 330 };

export function ScreenDemo({ html }: { html: string }) {
  const [device, setDevice] = useState<Device>("tablet");
  // Only a width that someone picks moves. The first one is there at once, so nothing below it shifts.
  const [moves, setMoves] = useState(false);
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
          onChange={(d) => {
            setMoves(true);
            setDevice(d);
          }}
          options={[
            { value: "phone", label: "Phone" },
            { value: "tablet", label: "Tablet" },
            { value: "desktop", label: "Desktop" },
          ]}
        />
        <span>{DEVICE_WIDTHS[device]} px wide</span>
      </div>
      <div className="bp-device" data-moves={moves || undefined}>
        <DeviceFrame width={DEVICE_WIDTHS[device]} className="overflow-hidden rounded-xl ring-1 ring-border">
          <LiveFrame title="An orders page at the chosen width" html={html} minHeight={ROOM[device]} onDraw={glideCards} />
        </DeviceFrame>
      </div>
      <Line>{'<div class="col-md-6 col-xl-3">'}</Line>
    </>
  );
}

/** The looks, and the lines of ui.css that make them. */
export function LookDemo({ below }: { below?: boolean }) {
  const { look } = useLook();
  const first = useRef(look.id);
  const moved = useRef(false);
  if (look.id !== first.current) moved.current = true;
  const picker = (
    <div className="bp-tools">
      <LookPicker label="Look" />
    </div>
  );
  return (
    <>
      {!below && picker}
      <CodeWindow file="css/ui.css">
        <pre>
          <code className="bp-line">
            {":root {\n"}
            {look.vars.map(([k, v]) => (
              <span key={k}>
                {`  ${k}: `}
                <em key={look.id} data-new={moved.current || undefined}>
                  {v}
                </em>
                {";\n"}
              </span>
            ))}
            {"}"}
          </code>
        </pre>
      </CodeWindow>
      {below && picker}
    </>
  );
}

export function ShadesDemo({ ramps }: { ramps: { name: string; shades: string[] }[] }) {
  const { look } = useLook();
  const box = useRef<HTMLDivElement>(null);
  const [wave, setWave] = useState(false);
  useShow(box, [[0, () => setWave(true)]]);
  return (
    <>
      <div ref={box} className="bp-shades" data-wave={wave || undefined} role="img" aria-label="Six colours in eleven shades each, from 50 to 950">
        <span />
        {SHADES.map((s) => (
          <small key={s}>{s}</small>
        ))}
        {[{ name: "primary", shades: look.ramp }, ...ramps].map((r) => (
          <div key={r.name} className="contents">
            <b>{r.name}</b>
            {r.shades.map((hex, i) => (
              <i key={i} style={{ background: hex, "--n": i } as CSSProperties} />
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
  // It shows the opposite of the page around it. It starts out the same, and turns when someone sees it.
  const [turned, setTurned] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  useShow(box, [[450, () => setTurned(true)]], () => setTurned(false));
  const mode = picked ?? (dark === turned ? "light" : "dark");
  return (
    <div ref={box} className="bp-show">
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
      <LiveFrame title="A report card in light or dark" html={html} dark={mode === "dark"} fit={false} minHeight={360} sweep />
      <Line>{`<html data-bs-theme="${mode}">`}</Line>
    </div>
  );
}

export const FormDemo = ({ html }: { html: string }) => (
  <>
    <LiveFrame title="A form with a date, a status and a price" html={html} minHeight={496} plain script />
    <Line>{'<input type="date" class="ui-input" data-ui-date>'}</Line>
  </>
);

export function ChartDemo({ html }: { html: string }) {
  const [view, setView] = useState<"table" | "chart">("chart");
  const chart = view === "chart";
  const box = useRef<HTMLDivElement>(null);
  const page = useRef<Document | null>(null);
  // The bars stay down until someone sees the chart, and grow again each time the table turns into it.
  const down = useRef(false);
  const up = () => {
    down.current = false;
    page.current?.documentElement.removeAttribute("data-down");
    if (page.current) growBars(page.current);
  };
  useShow(box, [[150, up]], () => (down.current = true));
  return (
    <div ref={box} className="bp-show">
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
      <LiveFrame
        title="Orders by day"
        html={chart ? html : html.replace(' data-ui-chart="column"', "")}
        minHeight={420}
        plain
        script
        css="[data-down] .ui-chart-plot path{opacity:0}"
        onDraw={(d) => {
          page.current = d;
          if (down.current) d.documentElement.setAttribute("data-down", "");
          else if (!calm()) growBars(d);
        }}
      />
      <Line>{chart ? '<table class="ui-table" data-ui-chart="column">' : '<table class="ui-table">'}</Line>
    </div>
  );
}

export const LangDemo = ({ html, blade }: { html: string; blade: string }) => (
  <>
    <CodeWindow file="order.blade.php" code={blade} copy="Copy the Blade code" />
    <CodeWindow file="order.html" code={html} copy="Copy the HTML code" />
  </>
);

export const TableDemo = () => <LiveFrame title="A table of orders with search, filters and pages" minHeight={480} plain script onDraw={dealRows} />;
