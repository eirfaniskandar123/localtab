"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Real frame widths, so the real sm:/md:/lg: media rules apply inside. */
export const DEVICE_WIDTHS = { phone: 375, tablet: 768, desktop: 1200 } as const;
export type Device = keyof typeof DEVICE_WIDTHS;

/**
 * A frame at its real width, scaled down to fit when the column is narrower. The page inside
 * still sees the full width, so screen-size classes switch exactly as they would on a device.
 * With no width it fills the column, so switching widths keeps the same frame inside.
 * Another width glides in: only then, so nothing moves when the window is resized.
 */
export function DeviceFrame({ width, children, className, onRoom }: { width?: number; children: React.ReactNode; className?: string; /** How wide the column is, for a frame that fills it. */ onRoom?: (px: number) => void }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(0);
  const [height, setHeight] = useState(150);
  const [last, setLast] = useState({ width, moves: false });
  if (last.width !== width) setLast({ width, moves: true });
  useEffect(() => {
    if (!last.moves) return;
    const t = setTimeout(() => setLast((l) => ({ ...l, moves: false })), 700);
    return () => clearTimeout(t);
  }, [last]);
  const tell = useRef(onRoom);
  tell.current = onRoom;
  useEffect(() => {
    if (avail) tell.current?.(avail);
  }, [avail]);
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      if (outer.current) setAvail(outer.current.clientWidth);
      if (inner.current) setHeight(inner.current.offsetHeight);
    });
    if (outer.current) ro.observe(outer.current);
    if (inner.current) ro.observe(inner.current);
    return () => ro.disconnect();
  }, []);
  const real = width ?? avail;
  const scale = avail && real > avail ? avail / real : 1;
  return (
    <div ref={outer} data-moves={last.moves ? "" : undefined} className="overflow-hidden data-moves:transition-[height] data-moves:duration-[550ms] data-moves:ease-(--motion-ease-in-out) motion-reduce:transition-none!" style={{ height: height * scale }}>
      <div
        ref={inner}
        className={cn(className ?? "overflow-hidden rounded-lg ring-1 ring-border", last.moves && "transition-[width,transform,margin] duration-[550ms] ease-(--motion-ease-in-out) motion-reduce:transition-none!")}
        style={{ width: real || "100%", transform: `scale(${scale})`, transformOrigin: "top left", marginLeft: avail ? Math.max(0, (avail - real) / 2) : "auto", marginRight: avail ? 0 : "auto" }}
      >
        {children}
      </div>
    </div>
  );
}
