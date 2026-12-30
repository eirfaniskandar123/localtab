"use client";

import { Monitor, Moon, Smartphone, Sun, Tablet } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { BootstrapFrame, type PreviewFont } from "@/components/ui-library/BootstrapFrame";
import { DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { statesScreen, themeScreen } from "@/lib/ui-theme/builder";
import { forcedStatesCss, previewCss } from "@/lib/ui-theme/library";
import { colorNames, type UiSettings } from "@/lib/ui-theme/settings";
import { partsOf, pointCss, stateCss } from "./points";
import { ShadeBoard } from "./ShadeBoard";
import type { StepName } from "./Stepper";
import { useSetting } from "./view";

const WIDTHS = { desktop: 1040, tablet: 768, phone: 375 } as const;
type Device = keyof typeof WIDTHS;
const DEVICES: [Device, string, typeof Monitor][] = [["desktop", "Desktop", Monitor], ["tablet", "Tablet", Tablet], ["phone", "Phone", Smartphone]];
const MODES: ["light" | "dark", string, typeof Sun][] = [["light", "Light", Sun], ["dark", "Dark", Moon]];

/** What a step shows first. Every step can show your theme on a page too. */
type View = "shades" | "states" | "page";
const OWN: Partial<Record<StepName, [View, string]>> = { Colour: ["shades", "Shades"], Buttons: ["states", "All states"] };
/** Settings of the Colour step that only show on a page. */
const ON_PAGE = ["greys", "gradient", "dark"];

/** Light or dark: the same as the site until you pick one. */
function useMode() {
  const [mode, setMode] = useState<"light" | "dark">("light");
  const picked = useRef(false);
  useEffect(() => {
    const html = document.documentElement;
    const read = () => !picked.current && setMode(html.classList.contains("dark") ? "dark" : "light");
    read();
    const see = new MutationObserver(read);
    see.observe(html, { attributeFilter: ["class"] });
    return () => see.disconnect();
  }, []);
  return [
    mode,
    (m: "light" | "dark") => {
      picked.current = true;
      setMode(m);
    },
  ] as const;
}

/** The stage: the shades of your colours, a button in every state, or your theme on a page. It follows the step and the setting that is open. */
export function Preview({ step, settings, font }: { step: StepName; settings: UiSettings; font?: PreviewFont | null }) {
  const { open, setOpen, colour, setColour } = useSetting();
  // The file is rebuilt on every change; let typing and dragging stay smooth while it catches up.
  const s = useDeferredValue(settings);
  const [picked, pickMode] = useMode();
  const [device, setDevice] = useState<Device | null>(null);
  const [room, setRoom] = useState<number>(WIDTHS.tablet);
  const [chosen, setChosen] = useState<{ step: StepName; view: View } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const darkOff = settings.dark === "off";
  const mode = darkOff ? "light" : picked;
  const own = OWN[step];
  const view: View = !own || (step === "Colour" && open && ON_PAGE.includes(open)) ? "page" : chosen?.step === step ? chosen.view : own[0];

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => el.clientWidth && setRoom(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const now = device ?? (room >= WIDTHS.desktop * 0.8 ? "desktop" : room >= WIDTHS.tablet * 0.76 ? "tablet" : "phone");
  const width = now === "desktop" ? Math.min(Math.max(room, WIDTHS.desktop), 1280) : WIDTHS[now];

  // Bring the part a setting changes into view.
  useEffect(() => {
    const parts = view === "page" && open && partsOf(open, settings);
    if (!parts) return;
    const t = setTimeout(() => {
      const el = box.current;
      const frame = el?.querySelector("iframe");
      const part = frame?.contentDocument?.querySelector(parts);
      if (!el || !frame || !part) return;
      const by = frame.getBoundingClientRect();
      const r = part.getBoundingClientRect();
      const scale = by.width / frame.offsetWidth;
      const top = by.top - el.getBoundingClientRect().top + r.top * scale;
      if (top < 0 || top + Math.min(r.height * scale, el.clientHeight / 2) > el.clientHeight) el.scrollBy({ top: top - 24, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }, 120);
    return () => clearTimeout(t);
    // Only when another setting opens, or the page comes back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, view]);

  const theme = useMemo(() => previewCss(s), [s]);
  const names = colorNames(s);
  const c = names.includes(colour) ? colour : "primary";
  const states = view === "states";
  const statesTheme = useMemo(() => (states ? `${theme}\n${forcedStatesCss(theme)}` : ""), [theme, states]);
  const page = useMemo(() => themeScreen(s, open === "gradient"), [s, open]);
  const openName = open?.startsWith("x:") ? (s.extraColors[Number(open.slice(2))]?.name ?? null) : open && names.includes(open) ? open : null;

  return (
    <section aria-label="Preview" className="tb-preview" data-view={view}>
      <div className="tb-view">
        <div role="group" aria-label="What to preview" className="tb-pick">
          {(own ? [own, ["page", "On a page"] as [View, string]] : [["page", "On a page"] as [View, string]]).map(([v, name]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setChosen({ step, view: v })}>
              {name}
            </button>
          ))}
        </div>
        {view === "page" && (
          <div role="group" aria-label="Preview width" className="tb-pick">
            {DEVICES.map(([d, name, Icon]) => (
              <button key={d} type="button" aria-pressed={now === d} aria-label={name} title={name} onClick={() => setDevice(d)}>
                <Icon aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        {view !== "shades" && (
          <div role="group" aria-label="Preview mode" className="tb-pick">
            {MODES.map(([m, name, Icon]) => (
              <button key={m} type="button" aria-pressed={mode === m} aria-label={name} title={m === "dark" && darkOff ? "Dark mode is off in this theme" : name} disabled={m === "dark" && darkOff} onClick={() => pickMode(m)}>
                <Icon aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="tb-stage">
        {/* The page is always there, so going back to it is instant. */}
        <div ref={box} className="tb-screen" data-mode={mode} inert={view !== "page"}>
          <DeviceFrame width={width} className="tb-paper">
            <BootstrapFrame title="Theme preview" body={page} themeCss={open && view === "page" ? theme + pointCss(open, s) : theme} mode={mode} font={font} fit minHeight={280} />
          </DeviceFrame>
        </div>
        {states && (
          <div className="tb-layer tb-states">
            <BootstrapFrame title="All states" body={statesScreen(c)} themeCss={statesTheme + stateCss(open)} mode={mode} font={font} minHeight={0} />
          </div>
        )}
        {view === "shades" && (
          <div className="tb-layer">
            <ShadeBoard
              s={s}
              open={openName}
              onOpen={(name) => {
                setColour(name);
                const i = s.extraColors.findIndex((x) => x.name === name);
                setOpen(i < 0 ? name : `x:${i}`);
              }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
