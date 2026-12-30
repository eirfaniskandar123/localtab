"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ModeSwitch, ScreenSwitch } from "@/components/ui/icon-switch";
import { BootstrapFrame, type PreviewFont } from "@/components/ui-library/BootstrapFrame";
import { DEVICE_WIDTHS, type Device, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { themeScreen } from "@/lib/ui-theme/builder";
import { previewCss } from "@/lib/ui-theme/library";
import type { UiSettings } from "@/lib/ui-theme/settings";
import { pointCss } from "./points";
import { useShown } from "./view";

/** Your theme on a real page, at the width of a phone, a tablet or a computer. It points at what you changed last. */
export function OnAPage({ s, font }: { /** The settings a moment later: the file is made again on every change. */ s: UiSettings; font: PreviewFont | null }) {
  const { at, mode, pickMode, darkOff } = useShown();
  const [device, setDevice] = useState<Device | null>(null);
  const [room, setRoom] = useState<number>(DEVICE_WIDTHS.tablet);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    const see = new ResizeObserver(() => el.clientWidth && setRoom(el.clientWidth));
    see.observe(el);
    return () => see.disconnect();
  }, []);
  const now = device ?? (room >= DEVICE_WIDTHS.desktop * 0.7 ? "desktop" : room >= DEVICE_WIDTHS.tablet * 0.76 ? "tablet" : "phone");
  const look = darkOff ? "light" : mode;
  const theme = useMemo(() => previewCss(s), [s]);
  const page = useMemo(() => themeScreen(s, at === "gradient"), [s, at]);
  return (
    <section aria-label="Preview" className="tb-page">
      <div className="tb-bar">
        <h2>On a page</h2>
        <ScreenSwitch value={now} onPick={setDevice} />
        <ModeSwitch value={look} onPick={pickMode} off={darkOff ? "Dark mode is off in this theme" : undefined} />
      </div>
      <div ref={box} className="tb-screen">
        <DeviceFrame width={DEVICE_WIDTHS[now]} className="tb-paper">
          <BootstrapFrame title="Theme preview" body={page} themeCss={at ? theme + pointCss(at, s) : theme} mode={look} font={font} fit minHeight={280} />
        </DeviceFrame>
      </div>
    </section>
  );
}
