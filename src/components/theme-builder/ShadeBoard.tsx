"use client";

import { Check, Copy } from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import { useCopy } from "@/components/ui-library/Code";
import { textShade, themeSurfaces } from "@/lib/ui-theme/css";
import { buildScale, inkOn } from "@/lib/ui-theme/scale";
import { SHADES, colorHex, colorNames, type UiSettings } from "@/lib/ui-theme/settings";
import { nameOf } from "./names";

type Shade = (typeof SHADES)[number];

/** What a shade is for, in one line. */
function use(name: string, shade: Shade, anchor: Shade, words: boolean): string {
  if (shade === anchor) return `This is the colour you chose. ui-btn-${name} is exactly this one.`;
  if (words) return "Soft and outline buttons, badges and coloured text use this one for their words, so they are easy to read.";
  return `Made from your colour. ${shade < anchor ? "Lighter" : "Darker"} than what you chose.`;
}

/** Every colour of the theme in all its shades. Open one and it fills the stage, with the code of each shade and the classes that use it. */
export function ShadeBoard({ s, open, onOpen }: { s: UiSettings; /** The colour that is open. */ open: string | null; onOpen: (name: string) => void }) {
  const { copied, copy } = useCopy();
  const [picked, setPicked] = useState<{ name: string; shade: Shade } | null>(null);
  const rows = useMemo(() => {
    const ground = themeSurfaces(s).light.bg;
    return colorNames(s).map((name) => {
      const scale = buildScale(colorHex(s, name));
      return { name, ...scale, words: textShade(scale, ground, "light") };
    });
  }, [s]);
  const row = rows.find((r) => r.name === open);
  const shade = row && (picked?.name === row.name ? picked.shade : row.anchor);
  return (
    <div className="tb-board" data-one={row ? "" : undefined}>
      <div className="tb-shades">
        {rows.map((r) => {
          const on = r === row;
          return (
            <div key={r.name} role="group" aria-label={`${nameOf(r.name)} shades`} inert={!!row && !on} data-on={on ? "" : undefined}>
              <span aria-hidden="true">{nameOf(r.name)}</span>
              {SHADES.map((sh) => (
                <button
                  key={sh}
                  type="button"
                  aria-label={`${r.name}-${sh}, ${r.shades[sh]}${sh === r.anchor ? ", your colour" : ""}`}
                  aria-pressed={on ? sh === shade : undefined}
                  onClick={() => {
                    setPicked({ name: r.name, shade: sh });
                    if (!on) onOpen(r.name);
                  }}
                  style={{ "--shade": r.shades[sh], "--on": inkOn(r.shades[sh]) } as CSSProperties}
                >
                  <b>{sh}</b>
                  <small>{r.shades[sh]}</small>
                  {sh === r.anchor && <i>Yours</i>}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      {row && shade && (
        <div className="tb-shade">
          <p>
            <b>
              {row.name}-{shade}
            </b>{" "}
            {use(row.name, shade, row.anchor, row.shades[shade] === row.words)}
          </p>
          <ul aria-label="Copy">
            {[row.shades[shade], `ui-btn-${row.name}${shade === row.anchor ? "" : `-${shade}`}`, `ui-bg-${row.name}-${shade}`, `ui-text-${row.name}-${shade}`].map((code) => (
              <li key={code}>
                <button type="button" aria-label={`Copy ${code}`} onClick={() => copy(code, code)}>
                  <code>{code}</code>
                  {copied === code ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
