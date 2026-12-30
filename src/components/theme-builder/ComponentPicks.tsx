"use client";

import { ChevronDown } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { sizeLabel } from "@/lib/ui-theme/export-files";
import { COMPONENT_GROUPS, COMPONENT_NAME, type ComponentId, includedComponents } from "@/lib/ui-theme/parts";
import { ALL_UTILITIES, UTILITY_GROUPS, type UiSettings, type UtilityGroup } from "@/lib/ui-theme/settings";
import type { Builder } from "./useBuilder";

const without = (list: readonly string[], remove: readonly string[]) => list.filter((x) => !remove.includes(x));
const withAlso = (list: readonly string[], add: readonly string[]) => [...new Set([...list, ...add])];
const kb = (n: number) => `+${sizeLabel(Math.max(100, Math.abs(n)))}`;

/** What a group is for, and the group it can't do without. */
const UTILITY_INFO: Record<UtilityGroup, [name: string, use: string, needs: UtilityGroup | null]> = {
  colors: ["Colour utilities", "Any shade as a background, words or a border", null],
  text: ["Text sizes and weights", "Larger, smaller, bold", null],
  shape: ["Corners, shadows and borders", "Round a box or lift it off the page", null],
  screens: ["Screen-size versions", "Another text size or corner on a phone", null],
  states: ["Hover and focus versions", "Another colour under the mouse", "colors"],
  gradients: ["Gradient building blocks", "Gradients of your own", null],
  motion: ["Motion", "Things that grow, move or fade in", null],
  layout: ["Grid, space and size", "Columns, padding and widths", null],
  effects: ["Opacity, rings and blur", "See-through, outlined or blurred", null],
};

/**
 * What goes in the file, one tick for each group. Open a group of components to choose one by one. A component that
 * another one you kept is built from stays in, and shows as ticked. `measure` gives the size of the file for some
 * settings, so each tick can show what it adds.
 */
export function ComponentPicks({ b, measure }: { b: Builder; measure: (s: UiSettings) => number }) {
  const { leaveOut, utilities: U } = b.settings;
  const [open, setOpen] = useState<string | null>(null);
  const included = useMemo(() => includedComponents(leaveOut), [leaveOut]);
  const setOut = (list: string[]) => b.update({ leaveOut: list });

  // Every size is a file made with a part and one made without it, so the ticks go first and the numbers follow.
  const s = useDeferredValue(b.settings);
  const sizes = useMemo(() => {
    const cache = new Map<string, number>();
    const size = (list: string[]) => {
      const key = list.join(",");
      let v = cache.get(key);
      if (v === undefined) cache.set(key, (v = measure({ ...s, leaveOut: list })));
      return v;
    };
    const add = (ids: readonly string[]) => size(without(s.leaveOut, ids)) - size(withAlso(s.leaveOut, ids));
    return {
      group: Object.fromEntries(COMPONENT_GROUPS.map((g) => [g.id, add(g.ids)])),
      each: Object.fromEntries((COMPONENT_GROUPS.find((g) => g.id === open)?.ids ?? []).map((id) => [id, add([id])])),
    };
  }, [s, measure, open]);
  const extras = useMemo(() => {
    const full = measure({ ...s, utilities: { ...ALL_UTILITIES } });
    return {
      ...Object.fromEntries(UTILITY_GROUPS.map((g) => [g, full - measure({ ...s, utilities: { ...ALL_UTILITIES, [g]: false, ...(g === "colors" ? { states: false } : {}) } })])),
      datatables: measure({ ...s, datatables: true }) - measure({ ...s, datatables: false }),
    } as Record<UtilityGroup | "datatables", number>;
  }, [s, measure]);

  return (
    <div className="tb-lists">
      <div>
        <h4>Components</h4>
        <ul>
          {COMPONENT_GROUPS.map((g) => {
            const none = g.ids.every((id) => leaveOut.includes(id));
            const all = g.ids.every((id) => !leaveOut.includes(id));
            const on = open === g.id;
            return (
              <li key={g.id} data-out={none ? "" : undefined}>
                <label>
                  <input
                    type="checkbox"
                    checked={all}
                    ref={(el) => {
                      if (el) el.indeterminate = !all && !none;
                    }}
                    onChange={() => setOut(all ? withAlso(leaveOut, g.ids) : without(leaveOut, g.ids))}
                  />
                  <span>
                    <b>{g.label}</b>
                    <small>
                      {g.ids.slice(0, 3).map((id) => COMPONENT_NAME[id]).join(", ")} and {g.ids.length - 3} more
                    </small>
                  </span>
                  <output>{kb(sizes.group[g.id])}</output>
                </label>
                <button type="button" className="tb-open" aria-expanded={on} aria-controls={on ? `pick-${g.id}` : undefined} aria-label={`Choose ${g.label.toLowerCase()} one by one`} onClick={() => setOpen(on ? null : g.id)}>
                  <ChevronDown aria-hidden="true" />
                </button>
                {on && (
                  <div id={`pick-${g.id}`} role="group" aria-label={g.label} className="tb-each">
                    {g.ids.map((id) => {
                      const inFile = included.has(id);
                      // Ticked only because another component uses it.
                      const needed = inFile && leaveOut.includes(id);
                      return (
                        <label key={id} title={needed ? "Another component you kept is built from it" : undefined}>
                          <input type="checkbox" checked={inFile} disabled={needed} onChange={() => setOut(leaveOut.includes(id) ? without(leaveOut, [id]) : withAlso(leaveOut, [id]))} />
                          <span>{COMPONENT_NAME[id as ComponentId]}</span>
                          <output>{needed ? "needed" : kb(sizes.each[id] ?? 0)}</output>
                        </label>
                      );
                    })}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div>
        <h4>Classes</h4>
        <ul>
          {UTILITY_GROUPS.map((g) => {
            const [name, use, needs] = UTILITY_INFO[g];
            const blocked = !!((needs && !U[needs]) || (g === "screens" && !U.text && !U.shape));
            return <Extra key={g} name={name} use={blocked ? (g === "states" ? "Needs the colour utilities" : "Needs text or corners") : use} size={extras[g]} on={U[g] && !blocked} off={blocked} onPick={(v) => b.update({ utilities: { ...U, [g]: v } })} />;
          })}
          <Extra name="DataTables look" use="For pages with the DataTables plugin" size={extras.datatables} on={b.settings.datatables} onPick={(datatables) => b.update({ datatables })} />
        </ul>
      </div>
    </div>
  );
}

const Extra = ({ name, use, size, on, off, onPick }: { name: string; use: string; size: number; on: boolean; off?: boolean; onPick: (v: boolean) => void }) => (
  <li data-out={on ? undefined : ""}>
    <label>
      <input type="checkbox" checked={on} disabled={off} onChange={(e) => onPick(e.target.checked)} />
      <span>
        <b>{name}</b>
        <small>{use}</small>
      </span>
      <output>{kb(size)}</output>
    </label>
  </li>
);
