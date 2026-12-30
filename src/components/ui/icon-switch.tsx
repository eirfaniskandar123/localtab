"use client";

import { type LucideIcon, Monitor, Moon, Smartphone, Sun, Tablet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DEVICE_WIDTHS, type Device } from "@/components/ui-library/DeviceFrame";
import { cn } from "@/lib/utils";

const CELL = 40;

/** One of a few choices, as icons. The mark slides to the one you pick. */
export function IconSwitch<T extends string>({ label, value, options, onPick, className }: { label: string; value: T | null; options: readonly (readonly [value: T, name: string, icon: LucideIcon, off?: string])[]; onPick: (v: T) => void; className?: string }) {
  const at = options.findIndex(([v]) => v === value);
  return (
    <div role="group" aria-label={label} className={cn("relative inline-flex w-fit shrink-0 rounded-lg bg-muted p-[3px]", className)}>
      {at >= 0 && (
        <span
          aria-hidden="true"
          className="absolute inset-y-[3px] left-[3px] rounded-md bg-card shadow-[0_0_0_1px_var(--border),0_1px_3px_rgb(0_0_0/0.08)] transition-transform duration-300 ease-(--motion-ease-out) motion-reduce:transition-none"
          style={{ width: CELL, transform: `translateX(${at * CELL}px)` }}
        />
      )}
      {options.map(([v, name, Icon, off]) => (
        <button
          key={v}
          type="button"
          aria-label={name}
          title={off ?? name}
          aria-pressed={v === value}
          disabled={!!off}
          onClick={() => onPick(v)}
          style={{ width: CELL }}
          className="relative grid h-[34px] cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground disabled:cursor-default disabled:opacity-40 aria-pressed:text-foreground"
        >
          <Icon className="size-[18px]" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

const SCREENS = [
  ["desktop", "Desktop", Monitor],
  ["tablet", "Tablet", Tablet],
  ["phone", "Phone", Smartphone],
] as const;

/** Counts from the old number to the new one, in step with the frame. */
function useCount(to: number) {
  const [now, setNow] = useState(to);
  const from = useRef(to);
  useEffect(() => {
    const start = from.current;
    from.current = to;
    if (start === to || matchMedia("(prefers-reduced-motion: reduce)").matches) return setNow(to);
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const x = Math.min(1, (t - t0) / 550);
      const eased = x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
      setNow(Math.round(start + (to - start) * eased));
      if (x < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return now;
}

/** The width an example is shown at, the same everywhere: an icon for each screen and its real width. */
export function ScreenSwitch({ value, onPick, label = "Screen width", px, className }: { value: Device; onPick: (d: Device) => void; label?: string; /** Its real width when it isn't the screen's own: a frame that fills its column. */ px?: number; className?: string }) {
  const real = px ?? DEVICE_WIDTHS[value];
  const count = useCount(real);
  return (
    <div className={cn("flex items-center gap-3", className)} data-screen-switch="">
      <IconSwitch label={label} value={value} options={SCREENS} onPick={onPick} />
      <span className="min-w-[96px] text-[14.5px] whitespace-nowrap text-muted-foreground tabular-nums">
        <span aria-hidden="true">{count}</span>
        <span className="sr-only">{real}</span> px wide
      </span>
    </div>
  );
}

/** Light or dark for an example. `off` says why dark can't be picked. */
export function ModeSwitch({ value, onPick, label = "Light or dark examples", off, className }: { value: "light" | "dark"; onPick: (m: "light" | "dark") => void; label?: string; off?: string; className?: string }) {
  return (
    <IconSwitch
      label={label}
      value={value}
      onPick={onPick}
      className={className}
      options={[
        ["light", "Light", Sun],
        ["dark", "Dark", Moon, off],
      ]}
    />
  );
}
