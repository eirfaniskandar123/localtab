"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { type Scale, inkOn } from "@/lib/ui-theme/scale";
import { SHADES } from "@/lib/ui-theme/settings";

/** A row of choices, all in view. The mark slides to the one you pick. */
export function Pick<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: readonly (readonly [T, string])[]; onPick: (v: T) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [mark, setMark] = useState<CSSProperties>();
  useEffect(() => {
    const el = box.current!;
    const read = () => {
      const on = el.querySelector<HTMLElement>('[aria-pressed="true"]');
      setMark(on?.offsetWidth ? { width: on.offsetWidth, height: on.offsetHeight, transform: `translate(${on.offsetLeft}px, ${on.offsetTop}px)` } : undefined);
    };
    read();
    const see = new ResizeObserver(read);
    see.observe(el);
    return () => see.disconnect();
  }, [value]);
  return (
    <div ref={box} role="group" aria-label={label} className="cx-pick" data-marked={mark ? "" : undefined}>
      {mark && <i aria-hidden="true" style={mark} />}
      {options.map(([v, name]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** The same with colours. */
export function PickColour({ label, value, options, onPick }: { label: string; value: string; options: readonly (readonly [value: string, name: string, hex: string])[]; onPick: (v: string) => void }) {
  return (
    <div role="group" aria-label={label} className="cx-pick cx-colours">
      {options.map(([v, name, hex]) => (
        <button key={v} type="button" aria-pressed={v === value} aria-label={name} title={name} onClick={() => onPick(v)}>
          <i style={{ background: hex }} />
        </button>
      ))}
    </div>
  );
}

/** All eleven shades of a colour with their numbers. A dot marks the shade that is the colour itself. */
export function PickShade({ label, value, scale, onPick }: { label: string; value: number; scale: Scale; onPick: (shade: (typeof SHADES)[number]) => void }) {
  return (
    <div role="group" aria-label={label} className="cx-shades">
      {SHADES.map((s) => (
        <button key={s} type="button" aria-label={String(s)} title={`${s} ${scale.shades[s]}${s === scale.anchor ? ", your colour" : ""}`} aria-pressed={s === value} data-yours={s === scale.anchor ? "" : undefined} onClick={() => onPick(s)} style={{ "--shade": scale.shades[s], "--on": inkOn(scale.shades[s]) } as CSSProperties}>
          {s}
        </button>
      ))}
    </div>
  );
}

/** The options of a playground: a name, and its choices beside it. Lines part them. */
export const Options = ({ children }: { children: ReactNode }) => <dl className="cx-choices">{children}</dl>;
export const Option = ({ name, wide, half, children }: { name: string; /** The whole width, for a long row. */ wide?: boolean; /** Short enough to share a row with another one on a phone. */ half?: boolean; children: ReactNode }) => (
  <div data-wide={wide ? "" : undefined} data-half={half ? "" : undefined}>
    <dt>{name}</dt>
    <dd>{children}</dd>
  </div>
);
