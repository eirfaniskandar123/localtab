"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { calm, useShow } from "@/components/bootstrap/motion";
import { ScreenSwitch } from "@/components/ui/icon-switch";
import { wireDataTable } from "@/components/ui-library/dataTableDemo";
import type { Device } from "@/components/ui-library/DeviceFrame";
import { componentById } from "@/lib/ui-theme/components";
import type { Try, Values } from "@/lib/ui-theme/components/forms-try";
import { TRY } from "@/lib/ui-theme/components/tries";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { UI_COLORS, colorHex } from "@/lib/ui-theme/settings";
import { uiEnhance } from "@/lib/ui-theme/ui-script";
import { Code } from "./Code";
import { useLib } from "./library";
import { TWO_MONTHS, noLinks } from "./examples-of";
import { morph } from "./morph";
import { Option, Options, Pick, PickColour } from "./Pick";
import { Sheet, useHands, useScreen } from "./Sheet";
import { SizeLines, SizeList, useSizes } from "./Sizes";
import { CodeChoice, LookChoice } from "./ShowIn";

/** A field stands in the middle, as wide as in a form. A form puts what people typed back to the start when a choice changes it. */
const PAGE = '<form data-spot class="cx-field"></form>';
/** Some parts of a table are a form themselves, and a form can't be in another one. A chart isn't a field. */
const TABLE_PAGE = '<div data-spot class="cx-field"></div>';
/** Below a field stays the same room when its hint or a list shows. Anything else is in the middle from top to bottom too, unless it opens. */
const cssOf = ({ room = "28rem", middle, opens, clicks, sizes }: Try, form: boolean) =>
  `.cx-field{max-width:${room};margin-inline:auto;padding:36px 16px}.cx-field>*{margin-inline:auto}${middle ? ".cx-field{display:grid;place-items:center;min-height:100vh;padding-block:0}" : form || opens || clicks ? "" : ".cx-field{box-sizing:border-box;min-height:100vh;align-content:center}"}${sizes ? LARGER : ""}${TWO_MONTHS}`;
/** Something small is drawn larger than it is, like the button on its page. */
const LARGER = "[data-spot]>*{transform:scale(1.4)}@media(min-width:600px){[data-spot]>*{transform:scale(2)}}";
const px = (tall: Try["tall"], v: Values) => (typeof tall === "function" ? tall(v) : tall);
/** The button of a list, a calendar, the counters or a menu. */
const opener = (d: Document | null) => d?.querySelector<HTMLElement>("[aria-haspopup][aria-expanded], [data-ui-menu] > summary") ?? null;
const isOpen = (d: Document | null) => {
  const button = opener(d);
  return button?.getAttribute("aria-expanded") === "true" || !!button?.parentElement?.matches("details[open]");
};
/** What a frame of this site can't do: it would ask with a pop-up of the browser, or send a form. */
const atRest = (html: string) => noLinks(html).replace(/ (?:onclick="[^"]*"|data-ui-autosubmit)/g, "");
const named = (el: Element) => el.getAttribute("aria-label") || el.textContent!.trim();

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

/** The columns someone hid are remembered. Here, each choice starts with all of them. */
function forget(id: string, d: Document) {
  try {
    localStorage.removeItem(`ui-columns:${id}:${d.location.pathname}`);
  } catch {
    // Storage is blocked, so nothing was remembered.
  }
}

/** A part to try a component that is only options: the real one, its options, and the code of what you chose. */
export function TryStage({ id }: { id: string }) {
  const c = componentById(id)!;
  const t = TRY[id];
  const lib = useLib();
  const [v, setV] = useState(t.start);
  const [open, setOpen] = useState(false);
  const [screen, setScreen] = useState<Device>("desktop");
  const at = useScreen(screen, !t.real);
  const { html, blade } = useMemo(() => t.make(v), [t, v]);
  const drawn = atRest(t.draw?.(html, v) ?? html);
  const opens = typeof t.opens === "function" ? t.opens(v) : t.opens;
  const { box, measure } = useSizes(t.sizes);
  /** A chart gets taller by itself: as a table, with more rows, or with its list below it on a phone. So does the menu of a top bar. The frame goes with it. */
  const grows = c.group === "charts" || c.group === "navigation" || ["alert", "flash", "skeleton"].includes(id);
  /** A message comes and goes while it plays by itself. The room for it stays, on a phone too. */
  const stays = c.group === "feedback";
  const [grown, setGrown] = useState(0);
  const fits = useRef<ResizeObserver | null>(null);
  useEffect(() => () => fits.current?.disconnect(), []);
  const fit = useCallback(
    (spot: Element) => {
      fits.current?.disconnect();
      if (!grows || !spot.firstElementChild) return;
      fits.current = new ResizeObserver(([e]) => setGrown(Math.ceil(e.target.getBoundingClientRect().height) + 72));
      fits.current.observe(spot.firstElementChild);
    },
    [grows],
  );

  const doc = useRef<Document | null>(null);
  const flip = () => lib.setMode(lib.mode === "dark" ? "light" : "dark");
  const now = useRef({ html: drawn, open, v, flip });
  now.current = { html: drawn, open, v, flip };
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
    const spot = d?.querySelector<HTMLElement>("[data-spot]");
    if (!d || !spot) return;
    if (c.script || now.current.html.includes("data-ui-")) {
      // The keyboard stays on the same thing, or on the first one when that is gone.
      const had = document.activeElement === d.defaultView?.frameElement && spot.contains(d.activeElement) ? named(d.activeElement!) : null;
      spot.innerHTML = now.current.html;
      for (const box of spot.querySelectorAll("[data-ui-dt][id]")) forget(box.id, d);
      uiEnhance(spot);
      fit(spot);
      settle();
      if (had !== null) {
        const all = [...spot.querySelectorAll<HTMLElement>("a[href], button, summary, input")];
        (all.find((el) => named(el) === had) ?? all[0])?.focus({ preventScroll: true });
      }
      measure(d);
      return;
    }
    const next = d.createElement("div");
    next.innerHTML = now.current.html;
    morph(spot, next);
    // The open tab, when the options picked one that is out of sight.
    const [row, tab] = [spot.querySelector(".ui-tabs"), spot.querySelector('.ui-tab[aria-current="page"]')];
    if (row && tab) {
      const [r, b] = [row.getBoundingClientRect(), tab.getBoundingClientRect()];
      if (b.left < r.left || b.right > r.right) row.scrollLeft += b.left - r.left - (r.width - b.width) / 2;
    }
    if (spot instanceof d.defaultView!.HTMLFormElement) spot.reset();
    fit(spot);
    measure(d);
  }, [c.script, settle, measure, fit]);
  const hands = useHands();
  const seen = useRef<MutationObserver | null>(null);
  const heard = useRef(new WeakSet<Document>());
  const wire = useCallback(
    (d: Document) => {
      doc.current = d;
      hands.watch(d);
      draw();
      seen.current?.disconnect();
      if (c.group === "tables") wireDataTable(d);
      // The frame can put its page in again. It listens once.
      if (t.flips && !heard.current.has(d)) d.addEventListener("click", (e) => t.flips!(e.target as Element) && now.current.flip());
      if (t.tap && !heard.current.has(d))
        for (const type of ["click", "change"])
          d.addEventListener(type, (e) => {
            const to = t.tap!(e.target as Element, now.current.v);
            if (to) set(to);
          });
      // It tells after it moved, and the event doesn't go up to the page.
      if (t.toggled && !heard.current.has(d)) d.addEventListener("toggle", (e) => set(t.toggled!((e.target as HTMLDetailsElement).open)), true);
      heard.current.add(d);
      if (!t.opens) return;
      // Its own button, Escape and a click beside it open and close it too.
      seen.current = new MutationObserver(() => setOpen(isOpen(d)));
      seen.current.observe(d.body, { subtree: true, attributeFilter: ["aria-expanded", "open"] });
    },
    [c.group, draw, t, hands, set],
  );
  useEffect(() => () => seen.current?.disconnect(), []);
  useEffect(draw, [draw, drawn]);
  // Light, dark or another ui.css can change the colour alone, which isn't a new size.
  useEffect(() => {
    const t = requestAnimationFrame(() => measure(doc.current));
    return () => cancelAnimationFrame(t);
  }, [measure, lib.mode, lib.exampleCss]);
  useEffect(settle, [settle, open]);

  const all = useRef<HTMLElement>(null);
  const display = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (t.opens && calm()) setOpen(true);
  }, [t.opens]);
  const clicks = t.clicks ?? [];
  const plays = t.play ?? [];
  // A click elsewhere can end it halfway through one of its own: then the choices are the same, and only the display is behind.
  const finish = () => {
    setV(t.start);
    if (t.phone) setScreen("desktop");
    if (!clicks.length && !plays.length) return;
    draw();
    // A section that was still opening or closing says so at the end of its movement.
    window.setTimeout(hands.unless([[0, draw]])[0][1], 500);
  };
  const last = Math.max(...t.show.map(([ms]) => ms), ...clicks.map(([ms]) => ms), ...plays.map(([ms]) => ms), t.phone?.[1] ?? 0) + 1500;
  useShow(all, hands.unless([...(t.opens ? [[900, () => setOpen(true)] as [number, () => void]] : []), ...t.show.map(([ms, patch]): [number, () => void] => [ms, () => set(patch)]), ...clicks.map(([ms, what]): [number, () => void] => [ms, () => doc.current?.querySelector<HTMLElement>(what)?.click()]), ...plays.map(([ms, go]): [number, () => void] => [ms, () => { const spot = doc.current?.querySelector("[data-spot]"); if (spot) go(spot); }]), ...(t.phone ?? []).map((ms, i): [number, () => void] => [ms, () => setScreen(i ? "desktop" : "phone")]), [last, finish]]), undefined, display);

  const lang = lib.lang === "blade" ? "Blade" : "HTML";
  const [first] = c.examples;
  const note = t.note?.(v);
  const also = t.also?.(v);
  return (
    <section id="playground" ref={all} aria-label={`Try the ${c.name.toLowerCase()}`} className="cx-try">
      {!t.apart && <span id={first.id} className="cx-spot" />}
      <div className="cx-card cx-tryer">
        <Options>
          {opens && (
            <Option name={opens} half={t.opensHalf}>
              <Pick label={opens} value={open ? "open" : "closed"} options={[["closed", "Closed"], ["open", "Open"]]} onPick={(to) => openIt(to === "open")} />
            </Option>
          )}
          {t.options(v).map((o) => (
            <Option key={o.id} name={o.name} half={o.half} wide={o.wide}>
              {o.colour ? (
                <PickColour label={o.name} value={v[o.id]} options={UI_COLORS.map((name) => [name, o.values.find(([id]) => id === name)![1], colorHex(lib.theme.settings, name)] as const)} onPick={(to) => set({ [o.id]: to })} />
              ) : (
                <Pick
                  label={o.name}
                  value={v[o.id]}
                  options={o.values}
                  onPick={(to) => {
                    set({ [o.id]: to });
                    if (o.onPhone) setScreen("phone");
                  }}
                />
              )}
            </Option>
          ))}
        </Options>
        <LookChoice>{t.screens && <ScreenSwitch value={screen} onPick={setScreen} px={at.px} className="cx-wide-only" />}</LookChoice>
        <Sheet at={at} tall={Math.max(px(t.tall, v), grown)} tallOnPhone={stays ? Math.max(px(t.tallOnPhone ?? t.tall, v), grown) : grows ? grown || px(t.tall, v) : t.tallOnPhone && px(t.tallOnPhone, v)} page={t.page ?? (c.group === "tables" || grows ? TABLE_PAGE : PAGE)} css={cssOf(t, c.group === "forms")} wire={wire} display={display} over={box && <SizeLines box={box} />} />
        {box && <SizeList box={box} />}
        {v.state === "error" && <p className="cx-said">{lib.lang === "blade" ? "After a failed validation, the error shows by itself. You only write it here to show one yourself." : "In Laravel, the error shows by itself after a failed validation. In plain HTML, you add these lines."}</p>}
        {note && <p className="cx-said">{note}</p>}
      </div>
      <Code name={<CodeChoice label="Code to show" />} code={lib.lang === "blade" ? blade : formatHtml(html)} copy={`Copy the playground ${lang}`} marks />
      {also && <Code name={<span>{also.name}</span>} code={also.code} copy={`Copy the code for ${also.name.toLowerCase()}`} marks />}
      <p className="cx-first">
        <span dangerouslySetInnerHTML={{ __html: t.apart ?? first.text }} /> First time? <a href="#setup">Add it to your project</a>.
      </p>
    </section>
  );
}
