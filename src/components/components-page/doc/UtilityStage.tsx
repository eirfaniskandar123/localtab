"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useShow } from "@/components/bootstrap/motion";
import type { Values } from "@/lib/ui-theme/components/forms-try";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { buildScale } from "@/lib/ui-theme/scale";
import { type Shade, colorHex } from "@/lib/ui-theme/settings";
import { UTILITY_TRY, fixTry } from "@/lib/ui-theme/utility-tries";
import { Code } from "./Code";
import { noLinks } from "./examples-of";
import { useLib } from "./library";
import { morph } from "./morph";
import { Option, Options, Pick, PickColour, PickShade } from "./Pick";
import { Sheet, useHands, useScreen } from "./Sheet";
import { LookChoice } from "./ShowIn";

const PAGE = '<div data-spot class="cx-field"></div>';
const CSS = ".cx-field{display:grid;align-content:center;justify-items:center;min-height:100vh;padding:16px}.cx-field>:is([class*=grid-cols],[style*=height]){width:min(100%,32rem)}";

/** A part to try the classes of a page: what you pick, how it looks, and the classes it takes. */
export function UtilityStage({ slug, name }: { slug: string; name: string }) {
  const t = UTILITY_TRY[slug];
  const lib = useLib();
  const s = lib.theme.settings;
  const [v, setV] = useState(t.start);
  // Another ui.css may not have the colour that was picked.
  const options = t.options(v, s);
  const lost = options.filter((o) => o.colour && !o.values.some(([id]) => id === v[o.id]));
  const now = lost.length ? { ...v, ...Object.fromEntries(lost.map((o) => [o.id, t.start[o.id]])) } : v;
  const html = t.make(now, s);
  const drawn = noLinks(now.at === "on" ? t.pointed!(html) : html);
  const set = useCallback((patch: Values) => setV((was) => fixTry(slug, { ...was, ...patch }, patch)), [slug]);

  const at = useScreen("desktop", true);
  const doc = useRef<Document | null>(null);
  const latest = useRef(drawn);
  latest.current = drawn;
  /** The same element takes the new classes, so one look goes over into the next. */
  const draw = useCallback(() => {
    const spot = doc.current?.querySelector("[data-spot]");
    if (!spot) return;
    const next = doc.current!.createElement("div");
    next.innerHTML = latest.current;
    morph(spot, next);
  }, []);
  const hands = useHands();
  const wire = useCallback(
    (d: Document) => {
      doc.current = d;
      hands.watch(d);
      draw();
    },
    [draw, hands],
  );
  useEffect(draw, [draw, drawn]);

  const all = useRef<HTMLElement>(null);
  const display = useRef<HTMLDivElement>(null);
  const last = t.show.at(-1)![0] + 1500;
  useShow(all, hands.unless([...t.show.map(([ms, patch]): [number, () => void] => [ms, () => set(patch)]), [last, () => setV(t.start)]]), undefined, display);

  const note = t.note?.(now, s);
  return (
    <section id="playground" ref={all} aria-label={`Try: ${name}`} className="cx-try">
      <div className="cx-card cx-tryer">
        <Options>
          {options.map((o) => (
            <Option key={o.id} name={o.name} half={o.half} wide={o.wide}>
              {o.shadesOf ? (
                <PickShade label={o.name} value={+now[o.id]} scale={buildScale(colorHex(s, now.colour))} onPick={(to: Shade) => set({ [o.id]: String(to) })} />
              ) : o.colour ? (
                <PickColour label={o.name} value={now[o.id]} options={o.values.map(([id, text]) => [id, text, colorHex(s, id)] as const)} onPick={(to) => set({ [o.id]: to })} />
              ) : (
                <Pick label={o.name} value={now[o.id]} options={o.values} onPick={(to) => set({ [o.id]: to })} />
              )}
            </Option>
          ))}
        </Options>
        <LookChoice />
        <Sheet at={at} tall={t.tall} page={PAGE} css={CSS} wire={wire} display={display} />
        {t.note && <p className="cx-said">{note || " "}</p>}
      </div>
      <Code name={<span className="cx-name">HTML</span>} code={formatHtml(html)} copy="Copy the playground HTML" marks />
    </section>
  );
}
