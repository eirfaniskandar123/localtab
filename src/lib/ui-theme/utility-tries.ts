import type { TryOption, Values } from "./components/forms-try";
import { buildScale, inkOn } from "./scale";
import { type Shade, type UiSettings, colorHex, colorNames } from "./settings";

/** What there is to try at the top of a utility page: its options, and the HTML with the classes they stand for. */
export interface UtilityTry {
  start: Values;
  options: (v: Values, s: UiSettings) => (TryOption & { /** All eleven shades of this colour, in one row. */ shadesOf?: string })[];
  make: (v: Values, s: UiSettings) => string;
  /** What it looks like with the pointer on it. A phone has no pointer, so it can be picked. */
  pointed?: (html: string) => string;
  note?: (v: Values, s: UiSettings) => string | false;
  /** What it shows by itself, once. Then it goes back to the start. */
  show: [ms: number, patch: Values][];
  tall: number;
}

const classes = (...all: (string | false)[]) => all.filter(Boolean).join(" ");
const colour = (id: string, name: string, s: UiSettings): TryOption => ({ id, name, colour: true, values: colorNames(s).map((c) => [c, c] as const) });
const AT: TryOption = { id: "at", name: "Show it", half: true, values: [["rest", "At rest"], ["on", "Pointed at"]] };
/** The classes with hover: in front, at work. The ones they take the place of go, so the order in ui.css doesn't matter. */
const onIt = (html: string) =>
  html.replace(/class="([^"]*)"/g, (_, all: string) => {
    const list = all.split(" ");
    const now = list.filter((c) => c.startsWith("hover:")).map((c) => c.slice(6));
    const kind = (c: string) => c.replace(/^-/, "").match(/^ui-(?:bg|text|border)/)?.[0];
    const gone = now.map(kind).filter(Boolean);
    return `class="${classes(...list.filter((c) => !c.includes(":") && !(gone.includes(kind(c)) && /-\d+$/.test(c))), ...now)}"`;
  });
const px = (n: number) => `${+n.toFixed(1)}px`;
const TEXT = { xs: 0.75, sm: 0.875, base: 1, lg: 1.125, xl: 1.25, "2xl": 1.5, "3xl": 1.875, "4xl": 2.25, "5xl": 3 } as Record<string, number>;
const same = (...all: string[]) => all.map((v) => [v, v] as const);

export const UTILITY_TRY: Record<string, UtilityTry> = {
  colours: {
    start: { on: "bg", colour: "success", shade: "100" },
    options: (v, s) => [
      { id: "on", name: "Where", values: [["bg", "Background"], ["text", "Text"], ["border", "Border"]] },
      colour("colour", "Colour", s),
      { id: "shade", name: "Shade", wide: true, values: [], shadesOf: v.colour },
    ],
    make: ({ on, colour: c, shade }, s) => {
      const hex = buildScale(colorHex(s, c)).shades[+shade as Shade];
      const cls =
        on === "bg"
          ? classes(`ui-bg-${c}-${shade}`, inkOn(hex) === "#ffffff" ? "ui-text-white" : "ui-text-black", "ui-rounded-xl", "ui-font-medium", "p-4")
          : on === "text"
            ? classes(`ui-text-${c}-${shade}`, "ui-text-2xl", "ui-font-semibold")
            : classes("ui-border-2", `ui-border-${c}-${shade}`, "ui-rounded-xl", "ui-font-medium", "p-4");
      return `<div class="${cls}">Order #1042 shipped</div>`;
    },
    note: ({ colour: c, shade }, s) => `${c} ${shade} is ${buildScale(colorHex(s, c)).shades[+shade as Shade]} in this theme.`,
    show: [[1000, { shade: "600" }], [2100, { on: "text" }], [3200, { colour: "info" }], [4300, { on: "border" }]],
    tall: 190,
  },
  text: {
    start: { size: "2xl", weight: "semibold", space: "normal" },
    options: () => [
      { id: "size", name: "Size", wide: true, values: same(...Object.keys(TEXT)) },
      { id: "weight", name: "Weight", values: same("normal", "medium", "semibold", "bold") },
      { id: "space", name: "Letters", values: [["tight", "Tight"], ["normal", "Normal"], ["wider", "Wide"]] },
    ],
    make: ({ size, weight, space }) => `<p class="${classes(`ui-text-${size}`, `ui-font-${weight}`, space !== "normal" && `ui-tracking-${space}`, "mb-0")}">Hand-drawn batik from Terengganu</p>`,
    note: ({ size }, s) => `ui-text-${size} is ${px(s.base * TEXT[size])} here: ${TEXT[size]} times the text size of the theme.`,
    show: [[1000, { size: "4xl" }], [2100, { weight: "bold" }], [3200, { space: "tight" }], [4300, { size: "lg", weight: "normal", space: "normal" }]],
    tall: 200,
  },
  "corners-and-shadows": {
    start: { corner: "2xl", side: "", shadow: "lg" },
    options: () => [
      { id: "corner", name: "Corner", wide: true, values: [["none", "None"], ["", "Your theme"], ...same("sm", "lg", "xl", "2xl", "3xl", "full")] },
      { id: "side", name: "Side", values: [["", "All"], ["t", "Top"], ["b", "Bottom"], ["s", "Start"], ["e", "End"]] },
      { id: "shadow", name: "Shadow", values: [["none", "None"], ...same("sm", "md", "lg", "xl")] },
    ],
    make: ({ corner, side, shadow }) => `<div class="${classes("ui-bg-surface", "ui-border", ["ui-rounded", side, corner].filter(Boolean).join("-"), shadow !== "none" && `ui-shadow-${shadow}`, "p-4")}">Order #1042 shipped</div>`,
    show: [[1000, { corner: "none" }], [2000, { corner: "3xl" }], [3000, { side: "t" }], [4000, { shadow: "xl" }]],
    tall: 210,
  },
  "hover-and-focus": {
    start: { on: "bg", colour: "primary", at: "rest" },
    options: (_, s) => [
      { id: "on", name: "Changes", values: [["bg", "Background"], ["text", "Text"], ["border", "Border"]] },
      AT,
      { ...colour("colour", "Colour", s), wide: true },
    ],
    make: ({ on, colour: c }) =>
      `<a href="/orders" class="${
        on === "bg"
          ? classes(`ui-bg-${c}-100`, `ui-text-${c}-800`, `hover:ui-bg-${c}-700`, "hover:ui-text-white")
          : on === "text"
            ? classes("ui-text-secondary-700", `hover:ui-text-${c}-600`)
            : classes("ui-border-2", "ui-border-secondary-200", "ui-text-body", `hover:ui-border-${c}-500`)
      } ui-transition ui-rounded-lg ui-font-semibold px-3 py-2 text-decoration-none">View orders</a>`,
    pointed: onIt,
    note: ({ at }) => at === "rest" && "Point at the link. On a phone, pick Pointed at.",
    show: [[1000, { at: "on" }], [2200, { at: "rest" }], [2700, { on: "border" }], [3300, { at: "on" }]],
    tall: 180,
  },
  gradients: {
    start: { shape: "linear-to-r", from: "primary", to: "info", via: "no" },
    options: (_, s) => [
      { id: "shape", name: "Shape", values: [["linear-to-r", "Across"], ["linear-to-br", "To a corner"], ["linear-to-b", "Down"], ["radial", "Radial"], ["conic", "Conic"]], wide: true },
      colour("from", "From", s),
      colour("to", "To", s),
      { id: "via", name: "Between", values: [["no", "Nothing"], ["warning", "warning"], ["success", "success"], ["white", "white"]], wide: true },
    ],
    make: ({ shape, from, to, via }) => `<div class="${classes(`ui-bg-${shape}`, `ui-from-${from}`, via !== "no" && `ui-via-${via}`, `ui-to-${to}`, "ui-rounded-2xl")}" style="height: 9rem"></div>`,
    show: [[1000, { shape: "linear-to-br" }], [2000, { to: "danger" }], [3000, { via: "warning" }], [4000, { shape: "radial" }]],
    tall: 220,
  },
  motion: {
    start: { move: "up", speed: "150", at: "rest" },
    options: () => [
      { id: "move", name: "Change", values: [["up", "Up"], ["larger", "Larger"], ["turned", "Turned"], ["all", "All three"]] },
      AT,
      { id: "speed", name: "Speed", wide: true, values: [["150", "150 ms"], ["300", "300 ms"], ["700", "700 ms"]] },
    ],
    make: ({ move, speed }) => {
      const is = (m: string) => move === m || move === "all";
      return `<div class="${classes("ui-card", "ui-transition", speed !== "150" && `ui-duration-${speed}`, is("up") && "hover:-ui-translate-y-2", is("larger") && "hover:ui-scale-110", is("turned") && "hover:ui-rotate-6")}">Order #1042 shipped</div>`;
    },
    pointed: onIt,
    note: ({ at }) => at === "rest" && "Point at the card. On a phone, pick Pointed at.",
    show: [[900, { at: "on" }], [1700, { at: "rest" }], [2300, { move: "larger", at: "on" }], [3100, { at: "rest" }], [3700, { move: "all", speed: "700", at: "on" }]],
    tall: 220,
  },
  "grid-and-space": {
    start: { columns: "3", first: "1", space: "5" },
    options: () => [
      { id: "columns", name: "Columns", half: true, values: same("2", "3", "4") },
      { id: "first", name: "First cell", half: true, values: [["1", "1"], ["2", "2"], ["full", "All"]] },
      { id: "space", name: "Space", wide: true, values: [["3", "ui-p-3"], ["5", "ui-p-5"], ["8", "ui-p-8"]] },
    ],
    make: ({ columns, first, space }) =>
      `<div class="ui-grid-cols-${columns} gap-2">\n${[1, 2, 3, 4, 5].map((n) => `  <div class="${classes("ui-bg-primary-soft", "ui-rounded-lg", "text-center", `ui-py-${space}`, n === 1 && first !== "1" && `ui-col-span-${first}`)}">${n}</div>`).join("\n")}\n</div>`,
    show: [[1000, { columns: "4" }], [2000, { first: "2" }], [3000, { columns: "2" }], [4000, { first: "full" }]],
    tall: 340,
  },
  effects: {
    start: { effect: "opacity", amount: "50" },
    options: ({ effect }) => [
      { id: "effect", name: "Effect", values: [["opacity", "Opacity"], ["ring", "Ring"], ["blur", "Blur"], ["grey", "Grey"]] },
      ...(effect === "grey"
        ? []
        : [{ id: "amount", name: "How much", values: effect === "opacity" ? same("20", "50", "80") : effect === "ring" ? same("1", "2", "4") : ([["sm", "sm"], ["", "Normal"], ["lg", "lg"]] as const) }]),
    ],
    make: ({ effect, amount }) => `<div class="${classes("ui-size-24", "ui-bg-gradient-info", "ui-rounded-xl", effect === "opacity" ? `ui-opacity-${amount}` : effect === "ring" ? `ui-ring-${amount}` : effect === "grey" ? "ui-grayscale" : ["ui-blur", amount].filter(Boolean).join("-"))}"></div>`,
    show: [[1000, { amount: "20" }], [2000, { effect: "ring", amount: "4" }], [3000, { effect: "blur", amount: "" }], [4000, { effect: "grey" }]],
    tall: 200,
  },
};

/** Each effect has amounts of its own. */
export const fixTry = (slug: string, next: Values, patch: Values): Values =>
  slug === "effects" && patch.effect && patch.amount === undefined ? { ...next, amount: { opacity: "50", ring: "2" }[patch.effect] ?? "" } : next;

/** What VS Code lists after each piece that is typed. Real classes: a test looks them up in ui.css. */
export const HINTS: { typed: string; list: string[]; at: number }[] = [
  { typed: "ui-b", list: ["ui-badge", "ui-btn", "ui-bg-page", "ui-border"], at: 0 },
  { typed: "ui-btn", list: ["ui-btn", "ui-btn-primary", "ui-btn-success", "ui-btn-lg"], at: 0 },
  { typed: "ui-btn ui-btn-s", list: ["ui-btn-secondary", "ui-btn-sm", "ui-btn-soft", "ui-btn-success"], at: 0 },
  { typed: "ui-btn ui-btn-su", list: ["ui-btn-success"], at: 0 },
  { typed: "ui-btn ui-btn-success", list: [], at: 0 },
];
