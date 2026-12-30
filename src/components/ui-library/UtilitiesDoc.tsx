"use client";

import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BLURS, COLUMNS, CURSORS, LEADING, MAX_WIDTHS, MILLISECONDS, MOVES, OPACITIES, RINGS, SCALES, SIZES, SPACES, TRACKING, TURNS } from "@/lib/ui-theme/class-lists";
import { RADII, SHADOWS, TEXT_SCALE, WEIGHTS } from "@/lib/ui-theme/css";
import { formatHtml } from "@/lib/ui-theme/format-html";
import { BREAKPOINT_NAMES, SHADES, colorNames } from "@/lib/ui-theme/settings";
import { UTILITY_PAGES, utilityFromOldId, utilityHref, type UtilityPage } from "@/lib/ui-theme/utility-pages";
import { UI_VERSION, versionName } from "@/lib/ui-theme/versions";
import { cn } from "@/lib/utils";
import { CodeBox } from "./Code";
import { BootstrapFrame } from "./BootstrapFrame";
import { ScreenSwitch } from "@/components/ui/icon-switch";
import { DEVICE_WIDTHS, DeviceFrame, type Device } from "./DeviceFrame";
import { LazyFrame, previewBody } from "./LazyFrame";
import { SearchButton, Sidebar, Toc } from "./Nav";
import { ThemeBar } from "./ThemeBar";
import { useLibrary, type Library } from "./useLibrary";
import { UpdateBanner, WhatsNewCard, WhatsNewLine } from "./WhatsNew";

const prose = "max-w-[68ch] text-muted-foreground [&_code]:rounded [&_code]:border [&_code]:border-border [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.85em] [&_code]:text-foreground";

/** A part of a page: a heading in "On this page", and what goes under it. */
interface Part {
  id: string;
  title: string;
  body: React.ReactNode;
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-100/90">
      <Info className="size-4 shrink-0 text-amber-400" aria-hidden="true" />
      {children}
    </p>
  );
}

function Example({ title, html, lib, minHeight }: { title: string; html: string; lib: Library; minHeight?: number }) {
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-border bg-card">
      <LazyFrame title={title} html={html} theme={{ css: lib.css, mode: lib.mode, font: lib.font }} minHeight={minHeight} />
      <CodeBox code={formatHtml(html)} copyLabel={`Copy the ${title.toLowerCase()} example`} className="rounded-none border-0 border-t" />
    </div>
  );
}

function Table({ rows, head = ["Class", "What it does"] }: { rows: [string, string][]; head?: [string, string] }) {
  return (
    <div className="mt-3 overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-120 text-left text-sm">
        <thead className="bg-muted/60 text-xs text-muted-foreground">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-3 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, b]) => (
            <tr key={a} className="border-t border-border align-top">
              <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-accent-foreground">{a}</td>
              <td className="px-3 py-2">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The gradient building blocks shown on the page: [classes, what it shows]. */
const tiles = (own: string): [string, string][] => [
  ["ui-bg-linear-to-r ui-from-primary ui-to-info", "Two colours, left to right"],
  ["ui-bg-linear-to-br ui-from-warning-300 ui-via-danger-500 ui-to-primary-700", "Three colours, to the bottom right"],
  ["ui-bg-linear-45 ui-from-success-400 ui-from-25% ui-to-info-600 ui-to-75%", "At 45°, with set positions"],
  ["ui-bg-radial ui-from-primary-300 ui-to-transparent", "Radial, fading out"],
  ["ui-bg-conic ui-from-primary ui-via-info ui-to-primary", "Conic"],
  [`ui-bg-linear-to-b md:ui-bg-linear-to-r ui-from-${own}-300 ui-to-${own}-700`, "Down on phones, across from md: up"],
];

/** The screen sizes example, with buttons for the width it's shown at. */
function ScreensPreview({ lib, html, title = "Screen sizes" }: { lib: Library; html: string; title?: string }) {
  const s = lib.theme.settings;
  const [device, setDevice] = useState<Device>("tablet");
  const width = DEVICE_WIDTHS[device];
  const on = (bp: (typeof BREAKPOINT_NAMES)[number]) => width >= s.breakpoints[bp];
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-3 py-2">
        <ScreenSwitch value={device} onPick={setDevice} />
        <span className="flex flex-wrap gap-1">
          {BREAKPOINT_NAMES.map((bp) => (
            <span key={bp} className={cn("rounded px-1.5 font-mono text-[11px]", on(bp) ? "bg-primary/25 text-accent-foreground" : "bg-muted text-muted-foreground")}>
              {bp}: ≥{s.breakpoints[bp]}
            </span>
          ))}
        </span>
      </div>
      <div className="bg-surface p-3">
        <DeviceFrame width={width}>
          <BootstrapFrame title={`${title} preview`} body={previewBody(html)} themeCss={lib.css} mode={lib.mode} font={lib.font} fit minHeight={120} />
        </DeviceFrame>
      </div>
      <CodeBox code={formatHtml(html)} copyLabel={`Copy the ${title.toLowerCase()} example`} className="rounded-none border-0 border-t" />
    </div>
  );
}

/** ui-scale-0 · -50 · -75 …: the first name in full, then what changes. */
const names = (base: string, all: readonly (string | number)[]) => all.map((n, i) => (i ? `-${n}` : `${base}-${n}`)).join(" · ");

const TEXT_EXTRAS = `<div style="max-width: 24rem">
  <p class="ui-text-xs ui-font-semibold ui-tracking-wider ui-text-primary mb-1">New this week</p>
  <h3 class="ui-text-2xl ui-font-bold ui-tracking-tight ui-text-balance mb-2">Hand-drawn batik from a workshop in Kuala Terengganu</h3>
  <p class="ui-text-muted ui-leading-relaxed ui-line-clamp-2 mb-0">Every length is drawn with hot wax and coloured by hand, so no two are the same. It takes about three days from the first line to the last wash.</p>
</div>`;
const HOVER_CARDS = `<div class="ui-grid-cols-3 gap-3 py-2 text-center ui-text-sm">
  <div class="ui-card ui-transition hover:-ui-translate-y-1">Up</div>
  <div class="ui-card ui-transition hover:ui-scale-105">Larger</div>
  <div class="ui-card ui-transition hover:ui-rotate-3">Turned</div>
</div>`;
const GROUP_CARD = `<a href="/orders" class="group ui-card ui-text-body text-decoration-none flex-row align-items-center gap-3" style="max-width: 22rem">
  <span class="ui-size-10 ui-bg-primary-soft ui-rounded-lg ui-transition group-hover:-ui-rotate-6 group-hover:ui-scale-110"></span>
  <span class="ui-font-medium">Today's orders</span>
  <span class="ms-auto ui-transition group-hover:ui-translate-x-1" aria-hidden="true">→</span>
</a>`;
const SPEEDS = `<div class="group d-grid gap-2 ui-text-sm ui-py-3">
${[150, 300, 700]
  .map((n) => `  <div class="d-flex align-items-center gap-3"><span class="ui-size-8 ui-bg-primary ui-rounded-lg ui-transition ui-duration-${n} group-hover:ui-translate-x-8 group-hover:ui-rotate-90"></span><span class="ui-mx-8">ui-duration-${n}</span></div>`)
  .join("\n")}
</div>`;
const ANIMATED = `<div class="d-flex flex-wrap align-items-center gap-5 ui-py-5 ui-text-sm">
${["spin", "pulse", "ping", "bounce", "enter"].map((n) => `  <div class="text-center"><span class="d-block mx-auto mb-3 ui-size-8 ui-bg-primary ${n === "ping" ? "ui-rounded-full" : "ui-rounded-lg"} ui-animate-${n}"></span>${n}</div>`).join("\n")}
</div>`;
const COLUMN_GRID = `<div class="ui-grid-cols-2 md:ui-grid-cols-4 gap-3">
  <div class="ui-card ui-col-span-2">Sales today<b class="ui-text-2xl">RM 4,210</b></div>
  <div class="ui-card">Orders<b class="ui-text-2xl">38</b></div>
  <div class="ui-card">Returns<b class="ui-text-2xl">2</b></div>
</div>`;
const SPACE_BOXES = `<div class="d-flex flex-wrap align-items-start gap-3 ui-text-sm">
${[3, 5, 8, 10].map((n) => `  <div class="ui-bg-primary-soft ui-rounded-lg ui-p-${n}"><span class="ui-bg-page ui-rounded-sm px-2">ui-p-${n}</span></div>`).join("\n")}
</div>`;
const SIZE_BOXES = `<div class="d-flex flex-wrap align-items-end gap-3 ui-text-xs ui-text-on-primary">
${[8, 10, 12, 16, 20].map((n) => `  <span class="d-grid text-center align-content-center ui-bg-primary ui-rounded-lg ui-size-${n}">${n}</span>`).join("\n")}
</div>`;
const SWIPE_ROW = `<div class="d-flex gap-3 ui-snap-x ui-scrollbar-none">
${["primary", "info", "success", "warning", "danger"].map((c) => `  <div class="ui-snap-start flex-shrink-0 ui-aspect-video ui-bg-gradient-${c} ui-rounded-xl" style="width: 15rem"></div>`).join("\n")}
</div>`;
const FADES = `<div class="d-flex flex-wrap gap-3 ui-text-sm">
${[100, 80, 60, 40, 20].map((n) => `  <div class="text-center"><span class="d-block mb-1 ui-size-16 ui-bg-primary ui-rounded-lg ui-opacity-${n}"></span>${n}</div>`).join("\n")}
</div>`;
const RING_BOXES = `<div class="d-flex flex-wrap gap-4 p-1 ui-text-sm">
  <div class="ui-card ui-shadow-lg ui-ring-2">Your main colour</div>
  <div class="ui-card ui-ring-2 ui-ring-success">ui-ring-success</div>
  <div class="ui-card ui-ring-4 ui-ring-warning">ui-ring-4</div>
  <div class="ui-card hover:ui-ring-2 hover:ui-ring-danger">Point at me</div>
</div>`;
const GLASS = `<div class="ui-bg-linear-to-r ui-from-primary-400 ui-via-info-400 ui-to-warning-300 ui-rounded-2xl p-4">
  <div class="ui-backdrop-blur-md ui-rounded-xl ui-text-black p-3" style="max-width: 18rem; background: rgb(255 255 255 / .6)">
    <p class="ui-font-semibold mb-1">Order #1042</p>
    <p class="ui-text-sm mb-0">Arrives on Friday.</p>
  </div>
</div>`;
const GREY = `<div class="d-flex flex-wrap gap-3">
${["primary", "success", "danger"].map((c) => `  <div class="ui-size-24 ui-bg-gradient-${c} ui-rounded-xl ui-grayscale ui-transition ui-duration-300 hover:ui-grayscale-0"></div>`).join("\n")}
</div>`;

/** What goes on each utility page: a short introduction, then its parts. */
function topic(page: UtilityPage, lib: Library): { intro: React.ReactNode; parts: Part[] } {
  const s = lib.theme.settings;
  const colours = colorNames(s);
  const own = s.extraColors[0]?.name ?? "primary";

  switch (page.slug) {
    case "colours": {
      const grid = `<div class="d-grid gap-2">\n${colours
        .map(
          (c) =>
            `<div class="d-flex align-items-center gap-1">\n  <span class="ui-text-sm ui-font-medium" style="width: 6.5rem">${c}</span>\n${SHADES.map((sh) => `  <span class="ui-bg-${c}-${sh} ui-rounded-md" style="flex: 1; height: 2rem" title="ui-bg-${c}-${sh}"></span>`).join("\n")}\n</div>`,
        )
        .join("\n")}\n</div>`;
      const note = `<div class="ui-bg-${own}-50 ui-border ui-border-${own}-200 ui-rounded-xl p-3" style="max-width: 28rem">\n  <p class="ui-text-${own}-800 ui-font-semibold mb-1">Order #1042 shipped</p>\n  <p class="ui-text-${own}-700 ui-text-sm mb-0">It arrives on Friday. Track it with Pos Laju.</p>\n</div>`;
      return {
        intro: (
          <>
            Background, text and border, in every shade from 50 to 950, for the built-in colours and your own. <code>ui-bg-{"{colour}"}-soft</code> is the pale tint soft buttons use, and it&apos;s right in dark mode too.
          </>
        ),
        parts: [
          { id: "shades", title: "Every shade", body: <Example title="Every shade" html={grid} lib={lib} minHeight={260} /> },
          {
            id: "codes",
            title: "Any colour code",
            body: (
              <>
                <p className={prose}>
                  A colour that isn&apos;t in your theme goes in square brackets, with 3 or 6 digits. It works on the components too: <code>ui-btn-[#0f766e]</code>, <code>ui-badge-[#be185d]</code>, <code>ui-alert-[#0369a1]</code>. ui.js writes the style for each code it finds, so your page needs ui.js {versionName(16)} or later.
                </p>
                <Example
                  title="Any colour code"
                  html={`<div class="ui-bg-[#ecfdf5] ui-border ui-border-[#6ee7b7] ui-rounded-xl p-3" style="max-width: 28rem">\n  <p class="ui-text-[#065f46] ui-font-semibold mb-2">Order #1042 shipped <span class="ui-badge ui-badge-[#be185d]">Gift</span></p>\n  <button type="button" class="ui-btn ui-btn-sm ui-btn-[#0f766e]">Track it</button>\n  <a href="#" class="ui-btn ui-btn-sm ui-btn-ghost hover:ui-bg-[#fde68a]">Not now</a>\n</div>`}
                  lib={lib}
                />
              </>
            ),
          },
          { id: "one-colour", title: "A note in one colour", body: <Example title="A note in one colour" html={note} lib={lib} /> },
          {
            id: "classes",
            title: "Classes",
            body: (
              <Table
                rows={[
                  ["ui-bg-{colour} · ui-bg-{colour}-{50…950}", "Background colour"],
                  ["ui-bg-{colour}-soft", "The pale tint soft buttons and badges use"],
                  ["ui-text-{colour}-{50…950}", "Text colour (ui-text-{colour} picks a readable shade by itself)"],
                  ["ui-text-on-{colour}", "Readable text on that colour"],
                  ["ui-border-{colour} · ui-border-{colour}-{50…950}", "Border colour (add ui-border for the line itself)"],
                  ["ui-bg-page · ui-bg-surface · ui-bg-field", "The theme's backgrounds, in light and dark"],
                  ["ui-text-body · ui-text-muted", "The theme's text colours"],
                  ["ui-border-subtle · ui-border-strong", "The theme's border colours"],
                  ["ui-bg-white · ui-bg-black · ui-text-white · ui-text-black · ui-bg-transparent", "Plain white, black and none"],
                ]}
              />
            ),
          },
        ],
      };
    }
    case "text": {
      const type = `<div class="d-grid gap-1">\n${TEXT_SCALE.map(([n]) => `  <p class="ui-text-${n} mb-0">ui-text-${n} · Order #1042 shipped</p>`).join("\n")}\n</div>`;
      const weights = `<p class="ui-text-lg mb-0">\n${WEIGHTS.map(([n]) => `  <span class="ui-font-${n} me-3">ui-font-${n}</span>`).join("\n")}\n</p>`;
      return {
        intro: <>A text size scale, measured from your theme&apos;s base size ({s.base}px here), so the whole scale grows if you raise it in Theme Builder. Each size sets a matching line height.</>,
        parts: [
          { id: "sizes", title: "Text sizes", body: <Example title="Text sizes" html={type} lib={lib} minHeight={300} /> },
          { id: "weights", title: "Weights", body: <Example title="Weights" html={weights} lib={lib} /> },
          {
            id: "more",
            title: "Spacing and long text",
            body: (
              <>
                <p className={prose}>
                  <code>ui-line-clamp-2</code> stops a text after two lines, with an ellipsis. <code>ui-text-balance</code> gives the lines of a title about the same length.
                </p>
                <Example title="Spacing and long text" html={TEXT_EXTRAS} lib={lib} />
              </>
            ),
          },
          {
            id: "classes",
            title: "Classes",
            body: <Table rows={[...TEXT_SCALE.map(([n, k]): [string, string] => [`ui-text-${n}`, `${+(s.base * k).toFixed(1)}px (${k} × base)`]), ...WEIGHTS.map(([n, w]): [string, string] => [`ui-font-${n}`, n === "head" ? `Your heading weight (${s.headWeight})` : w]),
              [names("ui-tracking", TRACKING.map(([n]) => n)), "The space between letters"],
              [names("ui-leading", LEADING.map(([n]) => n)), `The height of a line, from ${LEADING[0][1]} to ${LEADING[LEADING.length - 1][1]}`],
              ["ui-line-clamp-1 … ui-line-clamp-6", "Cuts the text after that many lines"],
              ["ui-text-balance · ui-text-pretty", "Lines of an even length, or no single word on the last line"],
              ["ui-tabular-nums", "Figures of the same width, for columns of numbers"],
            ]} />,
          },
        ],
      };
    }
    case "corners-and-shadows": {
      const corners = `<div class="d-flex flex-wrap gap-3">\n${RADII.map(([n]) => `  <div class="ui-bg-primary-100 ui-border ui-border-primary-200 ui-rounded${n ? `-${n}` : ""} ui-text-primary-800 ui-text-xs p-3" style="width: 8rem">ui-rounded${n ? `-${n}` : ""}</div>`).join("\n")}\n</div>`;
      const shadows = `<div class="d-flex flex-wrap gap-4 p-2">\n${SHADOWS.map(([n]) => `  <div class="ui-bg-page ui-shadow${n ? `-${n}` : ""} ui-rounded-lg ui-text-xs p-3" style="width: 8rem">ui-shadow${n ? `-${n}` : ""}</div>`).join("\n")}\n</div>`;
      return {
        intro: (
          <>
            <code>ui-rounded</code>, <code>ui-rounded-card</code>, <code>ui-shadow-sm</code>, <code>ui-shadow</code> and <code>ui-shadow-raised</code> use your theme&apos;s own values; the others are fixed sizes. One side at a time:{" "}
            <code>ui-rounded-t-xl</code>, <code>ui-rounded-b-none</code>, <code>ui-rounded-s-lg</code> (start) and <code>-e-</code> (end).
          </>
        ),
        parts: [
          { id: "corners", title: "Corners", body: <Example title="Corners" html={corners} lib={lib} minHeight={150} /> },
          { id: "shadows", title: "Shadows", body: <Example title="Shadows" html={shadows} lib={lib} minHeight={130} /> },
          {
            id: "classes",
            title: "Classes",
            body: (
              <Table
                rows={[
                  ...RADII.map(([n, v]): [string, string] => [`ui-rounded${n ? `-${n}` : ""}`, v.startsWith("var") ? `Your theme's ${n === "card" ? "card corner" : "corner"} (${n === "card" ? Math.min(28, Math.round(s.radius * 1.5)) : s.radius}px)` : v]),
                  ["ui-shadow-none … ui-shadow-xl, ui-shadow-raised", "Shadows, from none to large"],
                  ["ui-border · ui-border-0 · ui-border-2 · ui-border-4", "A line in the theme's border colour, or its width"],
                ]}
              />
            ),
          },
        ],
      };
    }
    case "screen-sizes": {
      const screens = `<div class="ui-card ui-rounded-lg md:ui-rounded-2xl lg:ui-shadow-lg">\n  <h3 class="ui-text-lg md:ui-text-2xl lg:ui-text-4xl ui-font-semibold mb-1">Order #1042</h3>\n  <p class="ui-text-muted ui-text-sm md:ui-text-base mb-0">3 items · RM 248.00 · ships today</p>\n</div>`;
      return {
        intro: (
          <>
            Put a screen size in front and the class only applies from that width up: <code>md:ui-text-2xl</code>. It works for text sizes, weights, corners, shadows, gradient directions and button sizes (<code>md:ui-btn-lg</code>). For
            layout and spacing, keep Bootstrap&apos;s own: <code>d-md-flex</code>, <code>p-lg-4</code>, <code>col-md-6</code>.
          </>
        ),
        parts: [
          { id: "try", title: "Try the widths", body: <ScreensPreview lib={lib} html={screens} /> },
          { id: "prefixes", title: "Prefixes", body: <Table head={["Prefix", "Applies from"]} rows={BREAKPOINT_NAMES.map((bp): [string, string] => [`${bp}:`, `${s.breakpoints[bp]}px wide and up`])} /> },
        ],
      };
    }
    case "hover-and-focus": {
      const states = `<div class="d-flex flex-wrap align-items-center gap-3">\n  <a href="/orders" class="ui-bg-primary-100 ui-text-primary-800 hover:ui-bg-primary-600 hover:ui-text-white ui-rounded-lg ui-font-semibold px-3 py-2 text-decoration-none">View orders</a>\n  <input type="text" class="ui-input focus:ui-border-success-500" placeholder="Focus me" style="max-width: 14rem">\n</div>`;
      return {
        intro: (
          <>
            Every colour class also comes with <code>hover:</code> and <code>focus:</code> in front: <code>hover:ui-bg-primary-600</code>, <code>focus:ui-border-success-500</code>. Classes that move, fade and blur have <code>hover:</code> versions too, on their own pages.
          </>
        ),
        parts: [{ id: "example", title: "Hover and focus", body: <Example title="Hover and focus" html={states} lib={lib} /> }],
      };
    }
    case "motion": {
      return {
        intro: (
          <>
            Put <code>ui-transition</code> on an element, and its changes happen over a moment instead of at once. Then say what changes with <code>hover:</code>. For people who ask their device for less motion, everything stays still.
          </>
        ),
        parts: [
          {
            id: "hover",
            title: "On hover",
            body: (
              <>
                <p className={prose}>Point at the cards. Moving, turning and sizing up work together on one element.</p>
                <Example title="On hover" html={HOVER_CARDS} lib={lib} minHeight={150} />
              </>
            ),
          },
          {
            id: "group",
            title: "A part of a card",
            body: (
              <>
                <p className={prose}>
                  Put <code>group</code> on the card and <code>group-hover:</code> on the part. The part then answers when you point anywhere on the card.
                </p>
                <Example title="A part of a card" html={GROUP_CARD} lib={lib} />
              </>
            ),
          },
          {
            id: "speed",
            title: "Speed",
            body: (
              <>
                <p className={prose}>
                  The number is in thousandths of a second. Point at the squares to see them move at three speeds.
                </p>
                <Example title="Speed" html={SPEEDS} lib={lib} minHeight={170} />
              </>
            ),
          },
          { id: "animations", title: "Animations", body: <Example title="Animations" html={ANIMATED} lib={lib} minHeight={120} /> },
          {
            id: "classes",
            title: "Classes",
            body: (
              <Table
                rows={[
                  ["ui-transition", "Colours, borders, shadows, opacity, blur and movement change over .15s"],
                  ["ui-transition-colors · -opacity · -shadow · -transform · -none", "Only those, or nothing"],
                  [names("ui-duration", MILLISECONDS), "How long it takes, in thousandths of a second"],
                  ["ui-delay-75 … ui-delay-1000", "A wait before it starts"],
                  ["ui-ease-linear · -in · -out · -in-out", "An even speed, a slow start, a slow end, or both"],
                  [names("ui-scale", SCALES), "The size in percent"],
                  [names("ui-rotate", TURNS), "Turns it that many degrees. A minus in front turns it back: -ui-rotate-6"],
                  [names("ui-translate-x", MOVES), "Moves it across. A step is .25rem, and -ui-translate-x-2 goes the other way"],
                  [names("ui-translate-y", MOVES), "Moves it down, or up with a minus in front"],
                  ["ui-animate-spin · -pulse · -ping · -bounce · -enter · -none", "Movement that goes on by itself; enter plays once"],
                  ["hover: · group-hover:", "In front of any scale, rotate or translate class"],
                ]}
              />
            ),
          },
        ],
      };
    }
    case "grid-and-space": {
      return {
        intro: (
          <>
            For what Bootstrap&apos;s own classes don&apos;t reach: a grid with any number of columns, space beyond <code>p-5</code>, and fixed widths and heights. All of them have <code>sm:</code> to <code>xxl:</code> versions.
          </>
        ),
        parts: [
          { id: "columns", title: "Columns", body: <ScreensPreview title="Columns" lib={lib} html={COLUMN_GRID} /> },
          {
            id: "space",
            title: "Space",
            body: (
              <>
                <p className={prose}>
                  A step is .25rem, so <code>ui-p-5</code> is 1.25rem. That is not the same as Bootstrap&apos;s <code>p-5</code>, which is 3rem. Use one of the two on an element: Bootstrap&apos;s always wins.
                </p>
                <Example title="Space" html={SPACE_BOXES} lib={lib} />
              </>
            ),
          },
          { id: "sizes", title: "Widths and heights", body: <Example title="Widths and heights" html={SIZE_BOXES} lib={lib} /> },
          {
            id: "swipe",
            title: "A row to swipe",
            body: (
              <>
                <p className={prose}>
                  <code>ui-snap-x</code> makes a row you can swipe or scroll. Each picture stops at the edge, because of <code>ui-snap-start</code>.
                </p>
                <Example title="A row to swipe" html={SWIPE_ROW} lib={lib} />
              </>
            ),
          },
          {
            id: "classes",
            title: "Classes",
            body: (
              <Table
                rows={[
                  [names("ui-grid-cols", COLUMNS), "A grid with that many equal columns. Add Bootstrap's gap-3 for space between"],
                  ["ui-col-span-2 … ui-col-span-12 · ui-col-span-full", "A cell over several columns, or all of them"],
                  ["ui-row-span-2 · -3 · -4", "A cell over several rows"],
                  [`ui-p-{${SPACES.join(", ")}}`, "Space inside. One step is .25rem"],
                  ["ui-px- · ui-py- · ui-pt- · ui-pb-", "Inside, on two sides or one"],
                  ["ui-m- · ui-mx- · ui-my- · ui-mt- · ui-mb- · ui-gap-", "Space outside, and between the cells of a grid or a row"],
                  [`ui-size-{${SIZES.join(", ")}}`, "The same width and height. ui-w- and ui-h- set one of them"],
                  [names("ui-max-w", MAX_WIDTHS.map(([n]) => n)), `The widest it gets, from ${MAX_WIDTHS[0][1]}rem to ${MAX_WIDTHS[MAX_WIDTHS.length - 1][1]}rem`],
                  ["ui-max-w-prose", "A comfortable width for reading, 65 letters"],
                  ["ui-w-fit · ui-min-w-0 · ui-min-h-screen", "As wide as its content, free to shrink, or at least as tall as the screen"],
                  ["ui-aspect-square · ui-aspect-video", "The shape of a picture or a video. With no sm: to xxl: versions, like the ones below"],
                  [names("ui-cursor", CURSORS), "The pointer over it"],
                  ["ui-scroll-smooth", "Links to a part of the page glide there"],
                  ["ui-snap-x · ui-snap-start · ui-snap-center · ui-scrollbar-none", "A row to swipe, where each part stops, and no scroll bar"],
                ]}
              />
            ),
          },
        ],
      };
    }
    case "effects": {
      return {
        intro: (
          <>
            All of these also work with <code>hover:</code> and <code>group-hover:</code> in front. Add <code>ui-transition</code> to make the change gradual.
          </>
        ),
        parts: [
          { id: "opacity", title: "Opacity", body: <Example title="Opacity" html={FADES} lib={lib} /> },
          {
            id: "rings",
            title: "Rings",
            body: (
              <>
                <p className={prose}>
                  A ring is a line around an element that takes no room, and it leaves a shadow in place. When the keyboard reaches the element, its focus ring shows instead.
                </p>
                <Example title="Rings" html={RING_BOXES} lib={lib} />
              </>
            ),
          },
          {
            id: "blur",
            title: "Frosted glass",
            body: (
              <>
                <p className={prose}>
                  <code>ui-backdrop-blur</code> blurs what is behind an element. Its background has to be partly see-through.
                </p>
                <Example title="Frosted glass" html={GLASS} lib={lib} />
              </>
            ),
          },
          { id: "grey", title: "Grey until hover", body: <Example title="Grey until hover" html={GREY} lib={lib} /> },
          {
            id: "classes",
            title: "Classes",
            body: (
              <Table
                rows={[
                  [names("ui-opacity", OPACITIES), "How solid it is, in percent"],
                  [names("ui-ring", RINGS), "A line around it, that many pixels wide"],
                  ["ui-ring-{colour}", "The ring in a theme colour. Your main colour without it"],
                  [BLURS.map(([n]) => `ui-blur${n && `-${n}`}`).join(" · "), `Blurs the element, up to ${BLURS[BLURS.length - 1][1]}px`],
                  ["ui-backdrop-blur · -none · -sm · -md · -lg · -xl", "Blurs what is behind it"],
                  ["ui-grayscale · ui-grayscale-0", "Takes the colour out, or gives it back"],
                ]}
              />
            ),
          },
        ],
      };
    }
    default: {
      const theme = `<div class="d-grid gap-3">
  <div class="ui-bg-gradient ui-rounded-2xl ui-text-white p-4">
    <p class="ui-text-sm ui-font-medium mb-1">December sale</p>
    <h3 class="ui-text-3xl ui-font-bold mb-0">Up to 40% off batik</h3>
  </div>
  <h3 class="ui-text-gradient ui-text-4xl ui-font-bold mb-0">Big sale this weekend</h3>
  <div class="d-flex flex-wrap gap-2">
${colours.slice(0, 6).map((c) => `    <span class="ui-bg-gradient-${c} ui-rounded-lg ui-text-white ui-text-xs ui-font-semibold px-3 py-2">ui-bg-gradient-${c}</span>`).join("\n")}
  </div>
</div>`;
      const blocks = `<div class="d-grid gap-3" style="grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr))">
${tiles(own === "primary" ? "success" : own)
  .map(
    ([cls, what]) => `  <figure class="m-0">
    <div class="${cls} ui-rounded-xl ui-border" style="height: 5rem"></div>
    <figcaption class="ui-text-xs ui-text-muted mt-1">${what}</figcaption>
  </figure>`,
  )
  .join("\n")}
</div>`;
      const gradientText = `<h3 class="ui-bg-linear-to-r ui-from-danger-500 ui-to-warning-400 ui-bg-clip-text ui-text-transparent ui-text-4xl ui-font-bold mb-0">Flash sale</h3>`;
      return {
        intro: (
          <>
            Your theme gradient in one class, set in Theme Builder&apos;s Colour step, and building blocks for any other gradient.
          </>
        ),
        parts: [
          {
            id: "theme-gradient",
            title: "Your theme gradient",
            body: (
              <>
                <p className={prose}>
                  <code>ui-bg-gradient</code> for a background, <code>ui-text-gradient</code> for text, and <code>ui-bg-gradient-{own}</code> for any colour (into its 800 shade).
                </p>
                <Example title="Theme gradient" html={theme} lib={lib} minHeight={260} />
              </>
            ),
          },
          {
            id: "building-blocks",
            title: "Building blocks",
            body: (
              <>
                <p className={prose}>
                  A shape (<code>ui-bg-linear-to-r</code>, <code>ui-bg-linear-45</code>, <code>ui-bg-radial</code>, <code>ui-bg-conic</code>), then the colours (<code>ui-from-</code>, <code>ui-via-</code>, <code>ui-to-</code>, in every colour and shade,
                  plus <code>white</code>, <code>black</code>, <code>transparent</code>, <code>page</code> and <code>surface</code>). Colours blend in OKLab, so the middle stays bright.
                </p>
                {!s.utilities.gradients && <Warning>{lib.theme.label} leaves the building blocks out. Turn them on in Theme Builder&apos;s Export step.</Warning>}
                <Example title="Gradient building blocks" html={blocks} lib={lib} minHeight={260} />
              </>
            ),
          },
          { id: "gradient-text", title: "Gradient text", body: <Example title="Gradient text" html={gradientText} lib={lib} /> },
          {
            id: "classes",
            title: "Classes",
            body: (
              <Table
                rows={[
                  ["ui-bg-gradient · ui-text-gradient", "Your theme gradient, on the background or on the text"],
                  [`ui-bg-gradient-{colour}`, "Any theme colour into its 800 shade, in your gradient's direction"],
                  ["ui-bg-linear-to-t … to-tl", "Linear, towards a side or corner (t, tr, r, br, b, bl, l, tl)"],
                  ["ui-bg-linear-0 … ui-bg-linear-315", "Linear at an angle, in steps of 45°"],
                  ["ui-bg-radial · ui-bg-conic", "From the middle outwards, or around the middle"],
                  ["ui-from-{colour} · ui-via-{colour} · ui-to-{colour}", "The colours. Without ui-to-, it fades to transparent"],
                  ["ui-from-0% … ui-to-100%", "Where a colour sits, in steps of 5%"],
                  ["md:ui-bg-linear-to-r", "A new direction from that width up (with a direction for phones too)"],
                  ["ui-bg-clip-text · ui-text-transparent", "Put any gradient on text"],
                ]}
              />
            ),
          },
        ],
      };
    }
  }
}

const NewTag = () => <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs font-semibold tracking-normal text-accent-foreground">New in {versionName(UI_VERSION)}</span>;

/** Old links to the one-page Utilities (/components/utilities#gradients) open the page that section moved to. */
function useOldLinks() {
  const router = useRouter();
  useEffect(() => {
    const page = utilityFromOldId(decodeURIComponent(window.location.hash.slice(1)));
    if (page) router.replace(utilityHref(page.slug));
  }, [router]);
}

function Overview({ lib }: { lib: Library }) {
  useOldLinks();
  return (
    <>
      <section id="pages" aria-labelledby="pages-h" className="scroll-mt-20 pt-10">
        <h2 id="pages-h" className="mb-3 text-xl font-semibold tracking-tight">
          The utilities
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {UTILITY_PAGES.map((p) => {
            const off = p.group && !lib.theme.settings.utilities[p.group];
            return (
              <li key={p.slug}>
                <Link href={utilityHref(p.slug)} className="flex h-full flex-col gap-1 rounded-xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:border-primary/60">
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    {p.title}
                    {p.since === UI_VERSION && <NewTag />}
                  </span>
                  <span className="text-sm text-muted-foreground">{p.lede}</span>
                  <span className="mt-auto pt-2 font-mono text-xs text-muted-foreground">{off ? `Not in ${lib.theme.label}` : p.sample}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <section id="builder" aria-labelledby="builder-h" className="scroll-mt-20 pt-10">
        <h2 id="builder-h" className="mb-2 text-xl font-semibold tracking-tight">
          Choose what&apos;s in your file
        </h2>
        <p className={prose}>
          The utilities are in the default ui.css. In{" "}
          <Link href="/theme-builder" className="font-medium text-primary hover:underline">
            Theme Builder
          </Link>
          &apos;s Export step you choose which groups go in your own, and see how much each adds. Servers usually send ui.css compressed, at about a fifth of its size.
        </p>
      </section>
    </>
  );
}

/** Previous and next utility page, the overview first. */
function PageLinks({ slug }: { slug: string }) {
  const at = UTILITY_PAGES.findIndex((p) => p.slug === slug);
  const prev = at > 0 ? { href: utilityHref(UTILITY_PAGES[at - 1].slug), title: UTILITY_PAGES[at - 1].title } : { href: "/components/utilities", title: "Overview" };
  const next = UTILITY_PAGES[at + 1];
  const cls = "flex flex-col gap-0.5 rounded-xl border border-border bg-card px-4 py-3 text-sm transition hover:border-primary/60";
  return (
    <nav aria-label="More utilities" className="mt-12 grid gap-3 sm:grid-cols-2">
      <Link href={prev.href} className={cls}>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <ArrowLeft className="size-3.5" aria-hidden="true" /> Previous
        </span>
        <span className="font-medium">{prev.title}</span>
      </Link>
      {next && (
        <Link href={utilityHref(next.slug)} className={cn(cls, "items-end text-right sm:col-start-2")}>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            Next <ArrowRight className="size-3.5" aria-hidden="true" />
          </span>
          <span className="font-medium">{next.title}</span>
        </Link>
      )}
    </nav>
  );
}

/** The Utilities docs: the overview (no slug) or one utility page. `guide` is made on the server so its text stays out of this script. */
export function UtilitiesDoc({ slug, guide, guideToc = [] }: { slug?: string; guide?: React.ReactNode; guideToc?: [string, string][] }) {
  const lib = useLibrary();
  const page = UTILITY_PAGES.find((p) => p.slug === slug);
  const content = page ? topic(page, lib) : null;
  const off = page?.group && !lib.theme.settings.utilities[page.group];
  const toc: [string, string][] = content
    ? [...content.parts.map((p): [string, string] => [p.id, p.title]), ...guideToc]
    : [
        ["pages", "The utilities"],
        ["builder", "Choose what's in your file"],
      ];

  return (
    <div className="mx-auto grid max-w-360 grid-cols-[minmax(0,1fr)] gap-x-10 px-4 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_12rem]">
      <Sidebar current={page ? `utilities/${page.slug}` : "utilities"} />
      <main className="min-w-0 pb-20 pt-6">
        <div className="mb-4 flex justify-end">
          <SearchButton />
        </div>
        <WhatsNewLine lib={lib} />
        <p className="text-sm font-medium text-primary">Utilities</p>
        <h1 className="mt-1 flex flex-wrap items-center gap-x-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          {page ? page.title : "Utilities"}
          {page?.since === UI_VERSION && <NewTag />}
        </h1>
        {content ? (
          <p className={`mt-2 text-lg ${prose}`}>{content.intro}</p>
        ) : (
          <>
            <p className={`mt-2 text-lg ${prose}`}>
              Small classes for the styling Bootstrap doesn&apos;t have: every colour in every shade, a text size scale, corners, shadows and gradients, each with <code>sm:</code> to <code>xxl:</code> versions. Every name starts with{" "}
              <code>ui-</code>, so they never clash with Bootstrap. They read your theme, your own colours included.
            </p>
          </>
        )}
        {off && <Warning>{lib.theme.label} leaves these out. Turn them on in Theme Builder&apos;s Export step.</Warning>}
        <div className="mt-6" />
        <ThemeBar lib={lib} />
        <UpdateBanner lib={lib} />

        {content ? (
          <>
            {content.parts.map((p) => (
              <section key={p.id} id={p.id} aria-labelledby={`${p.id}-h`} className="scroll-mt-20 pt-10">
                <h2 id={`${p.id}-h`} className="mb-2 text-xl font-semibold tracking-tight">
                  {p.title}
                </h2>
                {p.body}
              </section>
            ))}
            {guide}
            <PageLinks slug={page!.slug} />
          </>
        ) : (
          <Overview lib={lib} />
        )}
      </main>
      <Toc items={toc} top={<WhatsNewCard lib={lib} />} />
    </div>
  );
}
