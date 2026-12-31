"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { calm, useShow } from "@/components/bootstrap/motion";
import { ScreenSwitch } from "@/components/ui/icon-switch";
import type { Device } from "@/components/ui-library/DeviceFrame";
import { closeMenus, closeModal, closePanel, openModal, openPanel } from "@/components/ui-library/previewInteractions";
import type { UiComponent } from "@/lib/ui-theme/components";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { Code } from "./Code";
import { useLib } from "./library";
import { morph } from "./morph";
import { Option, Options, Pick } from "./Pick";
import { Sheet, useHands, useScreen } from "./Sheet";
import { CodeChoice, LookChoice } from "./ShowIn";

const WHAT = ".dropdown-menu,.modal,.offcanvas";
const find = (d: Document | null) => d?.querySelector<HTMLElement>(WHAT) ?? null;

/** Menus, pop-ups and side panels open without Bootstrap's JavaScript here. */
function show(d: Document, el: HTMLElement, open: boolean) {
  if (el.classList.contains("modal")) return open ? openModal(d, el) : void closeModal(d, el);
  if (el.classList.contains("offcanvas")) return open ? openPanel(d, el) : void closePanel(d, el);
  if (!open) return closeMenus(d);
  el.dataset.bsPopper = "static";
  el.classList.add("show");
  el.parentElement!.querySelector("[data-bs-toggle]")?.setAttribute("aria-expanded", "true");
}

/**
 * A part to try something that opens. It stands on a page of its own kind, and its button opens it, as on your site.
 * The option at the top opens it too.
 */
export function OpenStage({
  c,
  opens,
  page,
  html,
  blade,
  screen,
  setScreen,
  tall,
  tallOnPhone = tall,
  fills,
  note,
  steps = [],
  children,
}: {
  c: UiComponent;
  /** What it is called in the options: Menu, Pop-up or Side panel. */
  opens: string;
  /** The page around it, with an empty <div data-spot> where it goes. It stays the same. */
  page: string;
  html: string;
  blade: string;
  screen: Device;
  setScreen: (d: Device) => void;
  /** The height of the frame. */
  tall: number;
  /** On a phone the page behind it is longer. */
  tallOnPhone?: number;
  /** On a desktop the frame is as wide as the column, not as wide as a real screen. */
  fills?: boolean;
  /** Something to know about the choice, for the width the frame has. */
  note?: (px: number) => string | false;
  /** What it shows by itself, after it opened. The last one puts everything back. */
  steps?: [ms: number, () => void][];
  /** Its own options. */
  children: ReactNode;
}) {
  const lib = useLib();
  const [open, setOpen] = useState(false);
  const at = useScreen(screen, fills);

  const doc = useRef<Document | null>(null);
  const now = useRef({ html, open });
  now.current = { html, open };
  /** The same parts take the new classes, so what is open stays open. */
  const draw = useCallback(() => {
    const d = doc.current;
    const spot = d?.querySelector("[data-spot]");
    if (!d || !spot) return;
    const next = d.createElement("div");
    next.innerHTML = now.current.html;
    const was = find(d);
    const isOpen = !!was?.classList.contains("show");
    if (isOpen) {
      const el = next.querySelector<HTMLElement>(WHAT)!;
      for (const name of ["style", "role", "aria-modal", "data-bs-popper"]) if (was!.hasAttribute(name)) el.setAttribute(name, was!.getAttribute(name)!);
      el.classList.add("show");
      if (el.classList.contains("modal")) el.removeAttribute("aria-hidden");
      else if (el.classList.contains("dropdown-menu")) next.querySelector("[data-bs-toggle]")?.setAttribute("aria-expanded", "true");
    }
    morph(spot, next);
  }, []);
  const hands = useHands();
  const seen = useRef<MutationObserver | null>(null);
  const wire = useCallback(
    (d: Document) => {
      doc.current = d;
      hands.watch(d);
      seen.current?.disconnect();
      draw();
      const el = find(d);
      if (el && now.current.open) show(d, el, true);
      // Its own buttons, Escape and a click beside it open and close it too.
      seen.current = new MutationObserver(() => setOpen(!!find(d)?.classList.contains("show")));
      seen.current.observe(d.body, { subtree: true, attributeFilter: ["class"] });
    },
    [draw, hands],
  );
  useEffect(() => () => seen.current?.disconnect(), []);
  useEffect(draw, [draw, html]);
  useEffect(() => {
    const el = find(doc.current);
    if (el && el.classList.contains("show") !== open) show(doc.current!, el, open);
  }, [open]);

  const all = useRef<HTMLElement>(null);
  const display = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (calm()) setOpen(true);
  }, []);
  useShow(all, hands.unless([[900, () => setOpen(true)], ...steps]), undefined, display);

  const said = note?.(at.px ?? 1200);
  const lang = lib.lang === "blade" ? "Blade" : "HTML";
  const [first] = c.examples;
  return (
    <section id="playground" ref={all} aria-label={`Try the ${c.name.toLowerCase()}`} className="cx-try">
      <span id={first.id} className="cx-spot" />
      <div className="cx-card cx-tryer">
        <Options>
          <Option name={opens} half>
            <Pick label={opens} value={open ? "open" : "closed"} options={[["closed", "Closed"], ["open", "Open"]]} onPick={(v) => setOpen(v === "open")} />
          </Option>
          {children}
        </Options>
        <LookChoice>
          <ScreenSwitch value={screen} onPick={setScreen} px={at.px} className="cx-wide-only" />
        </LookChoice>
        <Sheet at={at} tall={tall} tallOnPhone={tallOnPhone} page={page} wire={wire} display={display} />
        {said && <p className="cx-said">{said}</p>}
      </div>
      <Code name={<CodeChoice label="Code to show" />} code={lib.lang === "blade" ? blade : formatHtml(html)} copy={`Copy the playground ${lang}`} marks />
      <p className="cx-first">
        <span dangerouslySetInnerHTML={{ __html: first.text }} /> First time? <a href="#setup">Add it to your project</a>.
      </p>
    </section>
  );
}
