"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { calm, useShow } from "@/components/bootstrap/motion";
import { ScreenSwitch } from "@/components/ui/icon-switch";
import type { Device } from "@/components/ui-library/DeviceFrame";
import { componentById } from "@/lib/ui-theme/components";
import { TRY, type Values } from "@/lib/ui-theme/components/forms-try";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { uiEnhance } from "@/lib/ui-theme/ui-script";
import { Code } from "./Code";
import { useLib } from "./library";
import { TWO_MONTHS } from "./examples-of";
import { morph } from "./morph";
import { Option, Options, Pick } from "./Pick";
import { Sheet, useHands, useScreen } from "./Sheet";
import { CodeChoice, LookChoice } from "./ShowIn";

/** The field stands in the middle, as wide as in a form. A form puts what people typed back to the start when a choice changes it. */
const PAGE = '<form data-spot class="cx-field"></form>';
const CSS = ".cx-field{max-width:28rem;margin-inline:auto;padding:36px 16px}" + TWO_MONTHS;
/** The button of a list, a calendar or the counters. */
const opener = (d: Document | null) => d?.querySelector<HTMLElement>("[aria-haspopup][aria-expanded]") ?? null;
const isOpen = (d: Document | null) => opener(d)?.getAttribute("aria-expanded") === "true";

/** Opens or closes it from outside. The keyboard stays where it was: opening takes it into the frame. */
function press(d: Document | null, open: boolean) {
  const button = opener(d);
  if (!button || isOpen(d) === open) return;
  const had = document.activeElement as HTMLElement | null;
  button.click();
  if (document.activeElement === had) return;
  if (had && had !== document.body) had.focus({ preventScroll: true });
  else {
    (document.activeElement as HTMLElement | null)?.blur();
    // Safari leaves it in the frame until the page's own window asks for it.
    if (document.activeElement?.tagName === "IFRAME") window.focus();
  }
}

/** A part to try a form input: the real one, its options, and the code of what you chose. */
export function FieldStage({ id }: { id: string }) {
  const c = componentById(id)!;
  const t = TRY[id];
  const lib = useLib();
  const [v, setV] = useState(t.start);
  const [open, setOpen] = useState(false);
  const [screen, setScreen] = useState<Device>("desktop");
  const at = useScreen(screen, true);
  const { html, blade } = useMemo(() => t.make(v), [t, v]);

  const doc = useRef<Document | null>(null);
  const now = useRef({ html, open });
  now.current = { html, open };
  const set = useCallback(
    (patch: Values) => {
      // What is disabled can't open, and an open list would cover the hint or the error.
      if (patch.state) setOpen(false);
      setV((was) => {
        const next = { ...was, ...patch };
        return t.fix?.(next, patch) ?? next;
      });
    },
    [t],
  );
  const openIt = (to: boolean) => {
    if (to && v.state === "disabled") set({ state: "normal" });
    setOpen(to);
  };

  /** Opens it only once the frame has its styles: before that, a list measures the wrong room and opens upwards. */
  const settle = useCallback(() => {
    const d = doc.current;
    if (!d?.defaultView) return;
    if (now.current.open && !d.getElementById("pt")?.textContent) d.defaultView.requestAnimationFrame(settle);
    else press(d, now.current.open);
  }, []);

  /** A plain field takes the new classes, so its colours go over into each other. ui.js makes its own fields again. */
  const draw = useCallback(() => {
    const d = doc.current;
    const spot = d?.querySelector<HTMLFormElement>("[data-spot]");
    if (!d || !spot) return;
    if (c.script) {
      spot.innerHTML = now.current.html;
      uiEnhance(spot);
      settle();
      return;
    }
    const next = d.createElement("div");
    next.innerHTML = now.current.html;
    morph(spot, next);
    spot.reset();
  }, [c.script, settle]);
  const hands = useHands();
  const seen = useRef<MutationObserver | null>(null);
  const wire = useCallback(
    (d: Document) => {
      doc.current = d;
      hands.watch(d);
      draw();
      seen.current?.disconnect();
      if (!t.opens) return;
      // Its own button, Escape and a click beside it open and close it too.
      seen.current = new MutationObserver(() => setOpen(isOpen(d)));
      seen.current.observe(d.body, { subtree: true, attributeFilter: ["aria-expanded"] });
    },
    [draw, t.opens, hands],
  );
  useEffect(() => () => seen.current?.disconnect(), []);
  useEffect(draw, [draw, html]);
  useEffect(settle, [settle, open]);

  const all = useRef<HTMLElement>(null);
  const display = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (t.opens && calm()) setOpen(true);
  }, [t.opens]);
  const last = t.show.at(-1)![0] + 1500;
  useShow(all, hands.unless([...(t.opens ? [[900, () => setOpen(true)] as [number, () => void]] : []), ...t.show.map(([ms, patch]): [number, () => void] => [ms, () => set(patch)]), [last, () => setV(t.start)]]), undefined, display);

  const lang = lib.lang === "blade" ? "Blade" : "HTML";
  const [first] = c.examples;
  return (
    <section id="playground" ref={all} aria-label={`Try the ${c.name.toLowerCase()}`} className="cx-try">
      <span id={first.id} className="cx-spot" />
      <div className="cx-card cx-tryer">
        <Options>
          {t.opens && (
            <Option name={t.opens} half={t.opensHalf}>
              <Pick label={t.opens} value={open ? "open" : "closed"} options={[["closed", "Closed"], ["open", "Open"]]} onPick={(to) => openIt(to === "open")} />
            </Option>
          )}
          {t.options(v).map((o) => (
            <Option key={o.id} name={o.name} half={o.half}>
              <Pick label={o.name} value={v[o.id]} options={o.values} onPick={(to) => set({ [o.id]: to })} />
            </Option>
          ))}
        </Options>
        <LookChoice>{t.screens && <ScreenSwitch value={screen} onPick={setScreen} px={at.px} className="cx-wide-only" />}</LookChoice>
        <Sheet at={at} tall={t.tall} tallOnPhone={t.tallOnPhone} page={PAGE} css={CSS} wire={wire} display={display} />
        {v.state === "error" && <p className="cx-said">{lib.lang === "blade" ? "After a failed validation, the error shows by itself. You only write it here to show one yourself." : "In Laravel, the error shows by itself after a failed validation. In plain HTML, you add these lines."}</p>}
      </div>
      <Code name={<CodeChoice label="Code to show" />} code={lib.lang === "blade" ? blade : formatHtml(html)} copy={`Copy the playground ${lang}`} marks />
      <p className="cx-first">
        <span dangerouslySetInnerHTML={{ __html: first.text }} /> First time? <a href="#setup">Add it to your project</a>.
      </p>
    </section>
  );
}
