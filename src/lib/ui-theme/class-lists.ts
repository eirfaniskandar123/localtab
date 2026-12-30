/**
 * The utility classes for motion, layout and effects, and the extra ones for text: [class, declarations].
 * css.ts writes them into ui.css, and the Utilities pages list them. Order matters: a later class wins,
 * so a class for all sides comes before the ones for two sides, and those before the ones for one side.
 */
export type ClassList = [cls: string, decls: string[]][];

/** Sizes in rem by step, one step is .25rem, the same scale as Tailwind's. */
const step = (n: number) => (n === 0 ? "0" : `${String(n / 4).replace(/^0/, "")}rem`);
const one = (cls: string, ...decls: string[]): [string, string[]] => [cls, decls.map((d) => `${d};`)];

export const MILLISECONDS = [75, 100, 150, 200, 300, 500, 700, 1000] as const;
export const SCALES = [0, 50, 75, 90, 95, 100, 105, 110, 125, 150] as const;
export const TURNS = [0, 1, 2, 3, 6, 12, 45, 90, 180] as const;
export const MOVES = [0, 0.5, 1, 2, 4, 8] as const;
export const OPACITIES = [0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const;
export const RINGS = [0, 1, 2, 4] as const;
export const COLUMNS = [1, 2, 3, 4, 5, 6, 8, 10, 12] as const;
export const SPACES = [3, 5, 8, 10, 16, 20, 24] as const;
export const SIZES = [4, 5, 6, 8, 10, 12, 16, 20, 24] as const;
export const MAX_WIDTHS: [string, number][] = [["xs", 20], ["sm", 24], ["md", 28], ["lg", 32], ["xl", 36], ["2xl", 42], ["3xl", 48], ["4xl", 56], ["5xl", 64], ["6xl", 72], ["7xl", 80]];
export const BLURS: [string, number][] = [["none", 0], ["sm", 4], ["", 8], ["md", 12], ["lg", 16], ["xl", 24]];
export const TRACKING: [string, string][] = [["tighter", "-.05em"], ["tight", "-.025em"], ["normal", "0"], ["wide", ".025em"], ["wider", ".05em"], ["widest", ".1em"]];
export const LEADING: [string, string][] = [["none", "1"], ["tight", "1.25"], ["snug", "1.375"], ["normal", "1.5"], ["relaxed", "1.625"], ["loose", "2"]];
export const CURSORS = ["pointer", "default", "grab", "not-allowed", "wait", "zoom-in"] as const;

/** How something changes, and movement that goes on by itself. */
export const TRANSITIONS: ClassList = [
  one("ui-transition", "transition: color, background-color, border-color, outline-color, box-shadow, opacity, filter, translate, scale, rotate", "transition-duration: .15s", "transition-timing-function: cubic-bezier(.4, 0, .2, 1)"),
  ...([["colors", "color, background-color, border-color, outline-color"], ["opacity", "opacity"], ["shadow", "box-shadow"], ["transform", "translate, scale, rotate"]] as const).map(([n, props]) => one(`ui-transition-${n}`, `transition: ${props}`, "transition-duration: .15s", "transition-timing-function: cubic-bezier(.4, 0, .2, 1)")),
  one("ui-transition-none", "transition: none"),
  ...MILLISECONDS.map((n) => one(`ui-duration-${n}`, `transition-duration: ${n}ms`)),
  ...MILLISECONDS.map((n) => one(`ui-delay-${n}`, `transition-delay: ${n}ms`)),
  one("ui-ease-linear", "transition-timing-function: linear"),
  one("ui-ease-in", "transition-timing-function: cubic-bezier(.4, 0, 1, 1)"),
  one("ui-ease-out", "transition-timing-function: cubic-bezier(0, 0, .2, 1)"),
  one("ui-ease-in-out", "transition-timing-function: cubic-bezier(.4, 0, .2, 1)"),
];
export const ANIMATIONS: ClassList = [
  one("ui-animate-spin", "animation: ui-spin 1s linear infinite"),
  one("ui-animate-pulse", "animation: ui-pulse 2s cubic-bezier(.4, 0, .6, 1) infinite"),
  one("ui-animate-ping", "animation: ui-ping 1s cubic-bezier(0, 0, .2, 1) infinite"),
  one("ui-animate-bounce", "animation: ui-bounce 1s infinite"),
  one("ui-animate-enter", "animation: ui-enter .4s cubic-bezier(0, 0, .2, 1) both"),
  one("ui-animate-none", "animation: none"),
];
/** Each has a value of its own, so moving, turning and sizing up work together. */
export const MOVEMENT: ClassList = [
  ...SCALES.map((n) => one(`ui-scale-${n}`, `scale: ${String(n / 100).replace(/^0\./, ".")}`)),
  ...TURNS.map((n) => one(`ui-rotate-${n}`, `rotate: ${n}deg`)),
  ...TURNS.filter(Boolean).map((n) => one(`-ui-rotate-${n}`, `rotate: -${n}deg`)),
  ...(["x", "y"] as const).flatMap((axis) =>
    ["", "-"].flatMap((minus) =>
      MOVES.filter((n) => n || !minus).map((n) => one(`${minus}ui-translate-${axis}-${n}`, `--ui-move-${axis}: ${n ? minus : ""}${n ? step(n) : "0px"}`, "translate: var(--ui-move-x) var(--ui-move-y)")),
    ),
  ),
];

const SPACE: [string, string][] = [["p", "padding"], ["px", "padding-inline"], ["py", "padding-block"], ["pt", "padding-top"], ["pb", "padding-bottom"], ["m", "margin"], ["mx", "margin-inline"], ["my", "margin-block"], ["mt", "margin-top"], ["mb", "margin-bottom"], ["gap", "gap"]];
export const GRID: ClassList = [
  ...COLUMNS.map((n) => one(`ui-grid-cols-${n}`, "display: grid", `grid-template-columns: repeat(${n}, minmax(0, 1fr))`)),
  ...COLUMNS.map((n) => one(`ui-col-span-${n}`, `grid-column: span ${n} / span ${n}`)),
  one("ui-col-span-full", "grid-column: 1 / -1"),
  ...[2, 3, 4].map((n) => one(`ui-row-span-${n}`, `grid-row: span ${n} / span ${n}`)),
];
export const SPACING: ClassList = SPACE.flatMap(([a, prop]) => SPACES.map((n) => one(`ui-${a}-${n}`, `${prop}: ${step(n)}`)));
export const SIZING: ClassList = [
  ...SIZES.map((n) => one(`ui-size-${n}`, `width: ${step(n)}`, `height: ${step(n)}`)),
  ...SIZES.map((n) => one(`ui-w-${n}`, `width: ${step(n)}`)),
  one("ui-w-fit", "width: fit-content"),
  ...SIZES.map((n) => one(`ui-h-${n}`, `height: ${step(n)}`)),
  ...MAX_WIDTHS.map(([n, v]) => one(`ui-max-w-${n}`, `max-width: ${v}rem`)),
  one("ui-max-w-prose", "max-width: 65ch"),
  one("ui-min-w-0", "min-width: 0"),
  one("ui-min-h-screen", "min-height: 100vh", "min-height: 100svh"),
];
/** These have no sm: to xxl: versions. */
export const PICTURES: ClassList = [one("ui-aspect-square", "aspect-ratio: 1"), one("ui-aspect-video", "aspect-ratio: 16 / 9")];
export const POINTERS: ClassList = CURSORS.map((c) => one(`ui-cursor-${c}`, `cursor: ${c}`));
export const SCROLLING: ClassList = [
  one("ui-scroll-smooth", "scroll-behavior: smooth"),
  one("ui-snap-x", "overflow-x: auto", "scroll-snap-type: x mandatory"),
  one("ui-snap-start", "scroll-snap-align: start"),
  one("ui-snap-center", "scroll-snap-align: center"),
  one("ui-scrollbar-none", "scrollbar-width: none"),
];

export const OPACITY: ClassList = OPACITIES.map((n) => one(`ui-opacity-${n}`, `opacity: ${String(n / 100).replace(/^0\./, ".")}`));
/** Blur and grey are two values of one filter, so both can be on at once. */
const FILTER = "filter: var(--ui-fx-blur,) var(--ui-fx-grey,)";
export const FILTERS: ClassList = [
  ...BLURS.map(([n, px]) => one(`ui-blur${n && `-${n}`}`, `--ui-fx-blur: blur(${px}px)`, FILTER)),
  one("ui-grayscale", "--ui-fx-grey: grayscale(1)", FILTER),
  one("ui-grayscale-0", "--ui-fx-grey: grayscale(0)", FILTER),
  ...BLURS.map(([n, px]) => one(`ui-backdrop-blur${n && `-${n}`}`, `-webkit-backdrop-filter: blur(${px}px)`, `backdrop-filter: blur(${px}px)`)),
];
/** A ring is an outline, so a shadow on the same element stays. The keyboard's focus ring comes first (see css.ts). */
export const ringClasses = (colours: string[]): ClassList => [
  ...RINGS.map((n) => one(`ui-ring-${n}`, n ? `outline: ${n}px solid var(--ui-primary)` : "outline: 0")),
  ...colours.map((c) => one(`ui-ring-${c}`, `outline-color: var(--ui-${c})`)),
];

export const TEXT_MORE: ClassList = [
  ...TRACKING.map(([n, v]) => one(`ui-tracking-${n}`, `letter-spacing: ${v}`)),
  ...LEADING.map(([n, v]) => one(`ui-leading-${n}`, `line-height: ${v}`)),
  ...[1, 2, 3, 4, 5, 6].map((n) => one(`ui-line-clamp-${n}`, "display: -webkit-box", "overflow: hidden", "-webkit-box-orient: vertical", `-webkit-line-clamp: ${n}`)),
  one("ui-text-balance", "text-wrap: balance"),
  one("ui-text-pretty", "text-wrap: pretty"),
  one("ui-tabular-nums", "font-variant-numeric: tabular-nums"),
];

/** What the classes above need besides: values that a child doesn't take over from its parent, and the two new movements. */
export const MOVE_SPACE = ["x", "y"].map((a) => `@property --ui-move-${a} {\n  syntax: "<length>";\n  inherits: false;\n  initial-value: 0px;\n}`).join("\n");
export const FILTER_SPACE = ["blur", "grey"].map((n) => `@property --ui-fx-${n} {\n  syntax: "*";\n  inherits: false;\n}`).join("\n");
export const MOVE_FRAMES = [
  "@keyframes ui-ping {\n  75%,\n  100% {\n    opacity: 0;\n    transform: scale(2);\n  }\n}",
  "@keyframes ui-bounce {\n  0%,\n  100% {\n    transform: translateY(-25%);\n    animation-timing-function: cubic-bezier(.8, 0, 1, 1);\n  }\n  50% {\n    transform: none;\n    animation-timing-function: cubic-bezier(0, 0, .2, 1);\n  }\n}",
];

/** A class name as a CSS selector: `hover` + `-ui-translate-y-0.5` becomes .hover\:-ui-translate-y-0\.5 */
export const selector = (cls: string, prefix = "") => `.${prefix ? `${prefix}\\:${cls}` : cls}`.replace(/\.(?=\d)/g, "\\.");
