"use client";

/** A row of choices, all in view. */
export function Pick<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: readonly (readonly [T, string])[]; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="cx-pick">
      {options.map(([v, name]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** The same with colours: the name of the one that is on stands after them. */
export function PickColour({ label, value, options, onPick }: { label: string; value: string; options: readonly (readonly [value: string, name: string, hex: string])[]; onPick: (v: string) => void }) {
  return (
    <div role="group" aria-label={label} className="cx-pick cx-colours">
      {options.map(([v, name, hex]) => (
        <button key={v} type="button" aria-pressed={v === value} aria-label={name} title={name} onClick={() => onPick(v)}>
          <i style={{ background: hex }} />
        </button>
      ))}
      <span aria-hidden="true">{options.find(([v]) => v === value)?.[1]}</span>
    </div>
  );
}
