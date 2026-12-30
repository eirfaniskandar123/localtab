"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { ModeSwitch } from "@/components/ui/icon-switch";
import { type Scale, inkOn } from "@/lib/ui-theme/scale";
import { SHADES } from "@/lib/ui-theme/settings";
import { useShown } from "./view";

/** One step: what it is for, light or dark for its examples, and its settings. */
export function Step({ label, title = label, lead, plain, children }: { label: string; title?: string; lead: string; /** Nothing in it is light or dark. */ plain?: boolean; children: ReactNode }) {
  const { mode, pickMode, darkOff } = useShown();
  return (
    <section aria-label={label} className="tb-step">
      <div className="tb-step-head">
        <div>
          <h2>{title}</h2>
          <p>{lead}</p>
        </div>
        {!plain && <ModeSwitch label="Light or dark settings" value={darkOff ? "light" : mode} onPick={pickMode} off={darkOff ? "Dark mode is off in this theme" : undefined} />}
      </div>
      {children}
    </section>
  );
}

/** Settings beside each other, with a hairline between them. */
export const Cells = ({ title, children }: { title?: string; children: ReactNode }) => (
  <>
    {title && <h3 className="tb-title">{title}</h3>}
    <div className="tb-cells">{children}</div>
  </>
);

/** One setting: its name, its choices, and an example of what it does below them. */
export function Cell({ id, title, value, note, span = 6, side, live, children }: { id: string; title: string; /** What it is set to. */ value?: ReactNode; note?: ReactNode; /** Of twelve. */ span?: 4 | 6 | 12; /** The example beside the choices, not below them. */ side?: boolean; live?: ReactNode; children?: ReactNode }) {
  const { setAt } = useShown();
  return (
    <div className="tb-cell" data-span={span} data-side={side ? "" : undefined} data-setting={id} onPointerDown={() => setAt(id)} onFocus={() => setAt(id)}>
      <div className="tb-cell-words">
        <div className="tb-cell-head">
          <h3>{title}</h3>
          {value !== undefined && <output>{value}</output>}
        </div>
        {note && <p>{note}</p>}
      </div>
      <div className="tb-cell-set">{children}</div>
      {live && <div className="tb-cell-live">{live}</div>}
    </div>
  );
}

/** A row of choices, all in view. The mark slides to the one you pick. */
export function Choose<T extends string | number>({ label, value, options, onPick }: { label: string; value: T; options: readonly (readonly [T, string])[]; onPick: (v: T) => void }) {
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
    <div ref={box} role="group" aria-label={label} className="tb-choose" data-marked={mark ? "" : undefined}>
      {mark && <i aria-hidden="true" style={mark} />}
      {options.map(([v, name]) => (
        <button key={String(v)} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** All eleven shades of a colour in one strip. A dot marks the shade that is the colour itself. */
export function Strip({ label, scale, value, name, onPick }: { label: string; scale: Scale; value: string | undefined; /** Say the whole name and code of a shade, not only its number. */ name?: string; onPick: (shade: (typeof SHADES)[number]) => void }) {
  return (
    <div role="group" aria-label={label} className="tb-strip">
      {SHADES.map((sh) => {
        const hex = scale.shades[sh];
        const yours = sh === scale.anchor;
        return (
          <button
            key={sh}
            type="button"
            aria-label={name ? `${name}-${sh}, ${hex}${yours ? ", your colour" : ""}` : String(sh)}
            title={`${sh} ${hex}${yours ? ", your colour" : ""}`}
            aria-pressed={value === String(sh)}
            data-yours={yours ? "" : undefined}
            onClick={() => onPick(sh)}
            style={{ "--shade": hex, "--on": inkOn(hex) } as CSSProperties}
          >
            <b>{sh}</b>
            <small>{hex}</small>
          </button>
        );
      })}
    </div>
  );
}

/** Settings as rows: a name, and its choices beside it. */
export const Rows = ({ children }: { children: ReactNode }) => <dl className="tb-rows">{children}</dl>;
export const Row = ({ name, children }: { name: string; children: ReactNode }) => (
  <div>
    <dt>{name}</dt>
    <dd>{children}</dd>
  </div>
);
