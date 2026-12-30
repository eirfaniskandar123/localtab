"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { ScreenSwitch } from "@/components/ui/icon-switch";
import { DEVICE_WIDTHS, type Device, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { LazyFrame } from "@/components/ui-library/LazyFrame";
import { shadesBlade, shadesHtml } from "@/lib/ui-theme/components/shades";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { UI_COLORS, colorHex } from "@/lib/ui-theme/settings";
import { Code } from "./Code";
import { useLib } from "./library";
import { Option, Options, Pick, PickColour } from "./Pick";
import { CodeChoice, LookChoice } from "./ShowIn";

/** The shades of one colour or all of them, to look at or to pick from, and the code for it. */
export function ShadesStage() {
  const lib = useLib();
  const theme = lib.theme.settings;
  const [color, setColor] = useState<string | null>(null);
  const [use, setUse] = useState<"show" | "pick">("show");
  const [numbers, setNumbers] = useState(true);
  const [screen, setScreen] = useState<Device>("desktop");
  const [own, setOwn] = useState(false);
  useEffect(() => {
    const small = matchMedia("(max-width: 767.98px)");
    const read = () => setOwn(small.matches);
    read();
    small.addEventListener("change", read);
    return () => small.removeEventListener("change", read);
  }, []);
  const names = [...UI_COLORS, ...theme.extraColors.map((c) => c.name)];
  const one = color && names.includes(color) ? color : null;
  const shown = { ...(one ? { colors: [one] } : {}), numbers, ...(use === "pick" ? { name: "color", label: "Colour", value: `${one ?? "primary"}-600` } : {}) };
  const html = shadesHtml(shown);
  const lang = lib.lang === "blade" ? "Blade" : "HTML";
  return (
    <section id="playground" aria-label="Try the colour shades" className="cx-try">
      <div className="cx-card cx-tryer">
        <Options>
          <Option name="Colours">
            <Pick label="Colours" value={one ? "one" : "all"} onPick={(v) => setColor(v === "all" ? null : "primary")} options={[["all", "All six"], ["one", "One"]]} />
          </Option>
          <Option name="Colour">
            <PickColour label="Colour" value={one ?? ""} onPick={setColor} options={names.map((c) => [c, c, colorHex(theme, c)] as const)} />
          </Option>
          <Option name="Numbers">
            <Pick label="Numbers" value={numbers ? "on" : "off"} onPick={(v) => setNumbers(v === "on")} options={[["on", "On"], ["off", "Off"]]} />
          </Option>
          <Option name="Use">
            <Pick label="Use" value={use} onPick={setUse} options={[["show", "Show them"], ["pick", "Pick one in a form"]]} />
          </Option>
        </Options>
        <LookChoice>
          <ScreenSwitch value={screen} onPick={setScreen} className="cx-wide-only" />
        </LookChoice>
        <div className="cx-table" data-mode={lib.mode} style={{ "--ground": lib.ground } as CSSProperties}>
          <DeviceFrame width={own ? undefined : DEVICE_WIDTHS[screen]} className="">
            <LazyFrame title="Preview of Colour shades" html={html} theme={{ css: lib.exampleCss, mode: lib.mode, font: lib.font }} minHeight={one ? 120 : 300} />
          </DeviceFrame>
        </div>
      </div>
      <Code name={<CodeChoice label="Code to show" />} code={lib.lang === "blade" ? shadesBlade(shown) : formatHtml(html)} copy={`Copy the playground ${lang}`} />
      <p className="cx-first">
        First time? <a href="#setup">Add it to your project</a> in two steps.
      </p>
    </section>
  );
}
