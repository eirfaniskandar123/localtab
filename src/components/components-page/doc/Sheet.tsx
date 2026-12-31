"use client";

import { type CSSProperties, type ReactNode, type RefObject, useEffect, useState } from "react";
import { BootstrapFrame } from "@/components/ui-library/BootstrapFrame";
import { DEVICE_WIDTHS, type Device, DeviceFrame } from "@/components/ui-library/DeviceFrame";
import { useLib } from "./library";

/** The screen of a playground. A phone shows the frame at its own width, and there is no width to pick. */
export function useScreen(screen: Device, /** On a desktop the frame is as wide as the column, not as wide as a real screen. */ fills?: boolean) {
  const [room, setRoom] = useState<number>();
  const [own, setOwn] = useState(false);
  useEffect(() => {
    const small = matchMedia("(max-width: 767.98px)");
    const read = () => setOwn(small.matches);
    read();
    small.addEventListener("change", read);
    return () => small.removeEventListener("change", read);
  }, []);
  const width = own || (fills && screen === "desktop") ? undefined : DEVICE_WIDTHS[screen];
  return { width, px: width ?? room, setRoom };
}

type Steps = [ms: number, () => void][];
/** A touch or a key in the frame ends what plays by itself. The page around a frame doesn't hear them. */
export function useHands() {
  return useState(() => {
    let mine = false;
    const take = () => void (mine = true);
    return {
      watch: (d: Document) => ["pointerdown", "keydown"].forEach((e) => d.addEventListener(e, take, true)),
      unless: (steps: Steps): Steps => steps.map(([ms, go]) => [ms, () => mine || go()]),
    };
  })[0];
}

/** What a playground shows: a page in a frame of its own, on a ground that goes on around it. */
export function Sheet({ at, tall, tallOnPhone = tall, page, css = "", wire, display, over }: { at: ReturnType<typeof useScreen>; tall: number; tallOnPhone?: number; page: string; css?: string; wire: (d: Document) => void; display: RefObject<HTMLDivElement | null>; /** Drawn on top of the page. */ over?: ReactNode }) {
  const lib = useLib();
  return (
    <div ref={display} className="cx-table" data-mode={lib.mode} style={{ "--ground": lib.ground } as CSSProperties}>
      <DeviceFrame width={at.width} className="" onRoom={at.setRoom}>
        <div className="relative" style={{ height: (at.px ?? 1200) < 576 ? tallOnPhone : tall }}>
          <BootstrapFrame live title="Playground preview" body={page} themeCss={`${lib.exampleCss}\nbody{overflow:hidden}${css}`} mode={lib.mode} font={lib.font} minHeight={0} wire={wire} />
          {over}
        </div>
      </DeviceFrame>
    </div>
  );
}
