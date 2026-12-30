"use client";

import { Monitor, Moon, Smartphone, Sun, Tablet } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { BootstrapFrame, type PreviewFont } from "@/components/ui-library/BootstrapFrame";
import { DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { STATES_SCREEN, themeScreen } from "@/lib/ui-theme/builder";
import { forcedStatesCss, previewCss } from "@/lib/ui-theme/library";
import type { UiSettings } from "@/lib/ui-theme/settings";
import { partsOf, pointCss } from "./points";

const WIDTHS = { desktop: 1040, tablet: 768, phone: 375 } as const;
type Device = keyof typeof WIDTHS;
const DEVICES: [Device, string, typeof Monitor][] = [["desktop", "Desktop", Monitor], ["tablet", "Tablet", Tablet], ["phone", "Phone", Smartphone]];
const MODES: ["light" | "dark", string, typeof Sun][] = [["light", "Light", Sun], ["dark", "Dark", Moon]];
/** The settings you can only see in a state: hover, pressed, focus and disabled. */
const STATES = ["hover", "press", "focus", "disabled"];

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

/** Your theme on a page, beside every step. It opens at the widest screen that still reads well here, and shows which parts the open setting changes. */
export function Preview({ settings, open, font }: { settings: UiSettings; /** The setting that is open. */ open: string | null; font?: PreviewFont | null }) {
  // The file is rebuilt on every change; let typing and dragging stay smooth while it catches up.
  const s = useDeferredValue(settings);
  const [picked, pickMode] = useMode();
  const [device, setDevice] = useState<Device | null>(null);
  const [fits, setFits] = useState<Device>("tablet");
  const [view, setView] = useState<"page" | "states">("page");
  const box = useRef<HTMLDivElement>(null);
  const darkOff = settings.dark === "off";
  const mode = darkOff ? "light" : picked;

  useEffect(() => setView(open && STATES.includes(open) ? "states" : "page"), [open]);

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => {
      const room = el.clientWidth;
      if (room) setFits(room >= WIDTHS.desktop * 0.8 ? "desktop" : room >= WIDTHS.tablet * 0.76 ? "tablet" : "phone");
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Bring the part a setting changes into view.
  useEffect(() => {
    const parts = open && partsOf(open, settings);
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
    // Only when another setting opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const states = view === "states";
  const theme = useMemo(() => previewCss(s), [s]);
  const css = useMemo(() => (states ? `${theme}\n${forcedStatesCss(theme)}` : theme), [theme, states]);
  const body = useMemo(() => (states ? STATES_SCREEN : themeScreen(s, open === "gradient")), [states, s, open]);
  const now = device ?? fits;

  return (
    <section aria-label="Preview" className="tb-preview">
      <div className="tb-view">
        <div role="group" aria-label="What to preview" className="tb-pick">
          {(
            [
              ["page", "Page"],
              ["states", "All states"],
            ] as const
          ).map(([v, name]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
              {name}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Preview width" className="tb-pick">
          {DEVICES.map(([d, name, Icon]) => (
            <button key={d} type="button" aria-pressed={now === d} aria-label={name} title={name} onClick={() => setDevice(d)}>
              <Icon aria-hidden="true" />
            </button>
          ))}
        </div>
        <div role="group" aria-label="Preview mode" className="tb-pick">
          {MODES.map(([m, name, Icon]) => (
            <button key={m} type="button" aria-pressed={mode === m} aria-label={name} title={m === "dark" && darkOff ? "Dark mode is off in this theme" : name} disabled={m === "dark" && darkOff} onClick={() => pickMode(m)}>
              <Icon aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
      <div ref={box} className="tb-screen" data-mode={mode}>
        <DeviceFrame width={WIDTHS[now]} className="tb-paper">
          <BootstrapFrame title={states ? "All states" : "Theme preview"} body={body} themeCss={open && !states ? css + pointCss(open, s) : css} mode={mode} font={font} fit minHeight={280} />
        </DeviceFrame>
      </div>
    </section>
  );
}
