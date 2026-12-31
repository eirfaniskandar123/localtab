import { BRANCHES, CHANNELS, type ChartData, ORDERS_FROM, PAYMENTS, PRODUCTS, PROFIT, SALES, SELLERS, STACK, TARGETS, VISITS, WEEKS, chartBlade, chartHtml, metersBlade, metersHtml, segBlade, segHtml, sparkHtml, sparkLabel, sparkTable } from "./charts";
import { DISPLAY_TRY } from "./display-try";
import type { Try, TryOption } from "./forms-try";

/** The playgrounds of Charts. The numbers are the component's own examples, so what you see is what the code draws. */
const THEME = [["primary", "Primary"], ["secondary", "Secondary"], ["success", "Success"], ["warning", "Warning"], ["danger", "Danger"], ["info", "Info"]] as const;
const COLOUR: TryOption = { id: "color", name: "Colour", values: THEME, colour: true };
const HEIGHT: TryOption = { id: "height", name: "Height", values: [["200", "200 px"], ["260", "260 px"], ["320", "320 px"]] };
/** 260 is what it is without the option. */
const height = (px: string) => (px === "260" ? undefined : Number(px));
const both = (c: ChartData) => ({ html: chartHtml(c), blade: chartBlade(c) });
const ROOM = "44rem";

/** The mouse over the drawing, at a part of its width and height, so the tooltip shows by itself. */
const over = (at: number) => (spot: Element) => {
  const hit = [...spot.querySelectorAll(".ui-chart-plot svg rect")].at(-1);
  if (!hit) return;
  const box = hit.getBoundingClientRect();
  hit.dispatchEvent(new PointerEvent("pointermove", { clientX: box.left + box.width * at, clientY: box.top + box.height * at }));
};
const overSlice = (n: number) => (spot: Element) => void spot.querySelector(`path[data-slice="${n}"]`)?.dispatchEvent(new PointerEvent("pointermove"));
/** The mouse goes over it from one side to the other. */
const across = (from: number, stops: number[]): Try["play"] => stops.map((at, i) => [from + i * 260, over(at)]);

// ---- Line chart ----
const line: Try = {
  room: ROOM,
  screens: true,
  tall: 420,
  start: { lines: "one", gap: "no", height: "260", color: "primary" },
  options: (v) => [
    { id: "lines", name: "Lines", values: [["one", "One"], ["three", "Three"]] },
    { id: "gap", name: "September", values: [["no", "Has a number"], ["yes", "Not known"]] },
    HEIGHT,
    // Three lines take the chart colours, so nobody mixes them up.
    ...(v.lines === "one" ? [COLOUR] : []),
  ],
  make: (v) => {
    const c = v.lines === "one" ? SALES : CHANNELS;
    const series = v.gap === "yes" ? Object.fromEntries(Object.entries(c.series).map(([name, values]) => [name, values.map((n, i) => (i === 8 ? null : n))])) : c.series;
    return both({ ...c, series, height: height(v.height), seriesColors: v.lines === "one" && v.color !== "primary" ? { Sales: v.color } : undefined });
  },
  note: (v) => v.gap === "yes" && "A month without a number leaves a gap in the line. Use 0 for a month that sold nothing.",
  show: [[3400, { lines: "three" }]],
  play: [...across(900, [0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8])!, ...across(4400, [0.8, 0.7, 0.6, 0.5])!],
};

// ---- Column chart ----
const column: Try = {
  room: ROOM,
  screens: true,
  tall: 420,
  start: { shows: "beside", before: "chart", parts: "three", own: "no", height: "260" },
  options: (v) => [
    { id: "shows", name: "Columns", values: [["beside", "Side by side"], ["stacked", "Stacked"], ["zero", "Below zero"]] },
    ...(v.shows === "beside" ? [{ id: "before", name: "Last week", values: [["chart", "Chart colour"], ["secondary", "Grey"]] } satisfies TryOption] : []),
    ...(v.shows === "stacked" ? [{ id: "parts", name: "Parts", values: [["two", "Two"], ["three", "Three"]] } satisfies TryOption] : []),
    ...(v.shows === "zero" ? [{ id: "own", name: "Colours", values: [["no", "All the same"], ["yes", "Loss and best"]] } satisfies TryOption] : []),
    HEIGHT,
  ],
  make: (v) => {
    const at = height(v.height);
    if (v.shows === "zero") return both({ ...PROFIT, height: at, colors: v.own === "yes" ? { Mar: "danger", Jun: "success" } : undefined });
    if (v.shows === "stacked") return both({ ...STACK, height: at, series: v.parts === "two" ? { Online: STACK.series.Online, "In store": STACK.series["In store"] } : STACK.series });
    return both({ ...WEEKS, height: at, seriesColors: v.before === "secondary" ? { "Last week": "secondary" } : undefined });
  },
  note: (v) => (v.shows === "stacked" ? "Stack only what adds up to one total. A stack leaves out numbers below zero." : v.shows === "beside" && v.before === "secondary" && "Grey says which week matters before anyone reads the names."),
  show: [[2800, { shows: "stacked" }], [4600, { shows: "zero" }], [5500, { own: "yes" }]],
  play: [...across(900, [0.07, 0.21, 0.35, 0.5, 0.64, 0.78])!, ...across(3300, [0.08, 0.25, 0.42, 0.58])!],
};

// ---- Bar chart ----
const bar: Try = {
  room: ROOM,
  screens: true,
  tall: 340,
  start: { many: "five", pages: "yes", one: "no", color: "primary" },
  options: (v) => [
    { id: "many", name: "Bars", values: [["five", "Five"], ["twelve", "Twelve"]] },
    // Five bars are one page.
    ...(v.many === "twelve" ? [{ id: "pages", name: "Shows", values: [["yes", "Five at a time"], ["no", "All at once"]] } satisfies TryOption] : []),
    { id: "one", name: "First bar", values: [["no", "The same"], ["yes", "Stands out"]] },
    COLOUR,
  ],
  make: (v) => {
    const c = v.many === "five" ? SELLERS : PRODUCTS;
    return both({
      ...c,
      paginate: v.many === "twelve" && v.pages === "no" ? false : undefined,
      seriesColors: v.color === "primary" ? undefined : { Sold: v.color },
      colors: v.one === "yes" ? { "Batik shirt": v.color === "success" ? "primary" : "success" } : undefined,
    });
  },
  note: (v) => v.many === "twelve" && v.pages === "yes" && "Every page has the same scale, so the bars on two pages compare.",
  show: [[2500, { one: "yes" }], [3900, { many: "twelve", one: "no" }]],
  play: across(900, [0.1, 0.3, 0.5, 0.7, 0.9]),
};

// ---- Pie chart ----
const ABOUT = { FPX: "Straight from a bank account", Card: "Visa and Mastercard", "E-wallet": "GrabPay and Boost", Cash: "Paid when the order arrives" };
const pie: Try = {
  room: ROOM,
  screens: true,
  tall: 400,
  start: { design: "pie", parts: "four", notes: "no", colors: "chart" },
  options: (v) => [
    { id: "design", name: "Design", values: [["pie", "Pie"], ["list", "Doughnut and list"]] },
    ...(v.design === "list" ? [{ id: "parts", name: "Parts", values: [["four", "Four"], ["twelve", "Twelve"]] } satisfies TryOption] : []),
    ...(v.design === "list" && v.parts === "four" ? [{ id: "notes", name: "Under a name", values: [["no", "Nothing"], ["yes", "A line of text"]] } satisfies TryOption] : []),
    ...(v.parts === "four" ? [{ id: "colors", name: "Colours", values: [["chart", "Chart colours"], ["theme", "Your theme"]] } satisfies TryOption] : []),
  ],
  // A pie of twelve is hard to read. Its names and texts belong to the four.
  fix: (next, patch) => (patch.design === "pie" ? { ...next, parts: "four", notes: "no" } : patch.parts === "twelve" ? { ...next, notes: "no", colors: "chart" } : next),
  make: (v) => {
    if (v.parts === "twelve") return both(BRANCHES);
    const list = v.design === "list";
    return both({ ...PAYMENTS, ...(list && { design: "list", totalLabel: "Orders" }), notes: v.notes === "yes" ? ABOUT : undefined, colors: v.colors === "theme" ? { FPX: "primary", Card: "info", "E-wallet": "success", Cash: "warning" } : undefined });
  },
  note: (v) => v.parts === "twelve" && "The list comes in pages. Point at any part of the doughnut, and the list goes to its page.",
  show: [[2500, { design: "list" }], [4600, { notes: "yes" }]],
  play: [[900, overSlice(0)], [1300, overSlice(1)], [1700, overSlice(2)], [2100, overSlice(3)], [3200, overSlice(0)], [3600, overSlice(1)], [4000, overSlice(2)]],
};

// ---- Segmented bar ----
const PARTS: Record<string, [string, number][]> = {
  three: [["Online", 590], ["In store", 398], ["Other", 296]],
  four: ORDERS_FROM.parts,
  six: [["Online", 590], ["In store", 398], ["Marketplace", 218], ["Phone", 44], ["Fairs", 22], ["Other", 12]],
};
const OWN = ["primary", "info", "success", "warning", "danger", "secondary"];
const segmented: Try = {
  room: ROOM,
  screens: true,
  tall: 210,
  start: { look: "tall", parts: "four", colors: "chart" },
  options: (v) => [
    { id: "look", name: "Look", values: [["tall", "With shares"], ["thin", "Thin, with a list"]] },
    { id: "parts", name: "Parts", values: [["three", "Three"], ["four", "Four"], ["six", "Six"]] },
    // The shares are written on the tall bar, in ink that goes with the chart colours.
    ...(v.look === "thin" ? [{ id: "colors", name: "Colours", values: [["chart", "Chart colours"], ["theme", "Your theme"]] } satisfies TryOption] : []),
  ],
  fix: (next) => (next.look === "tall" ? { ...next, colors: "chart" } : next),
  make: (v) => {
    const s = { ...ORDERS_FROM, parts: PARTS[v.parts], ...(v.look === "thin" && { thin: true }), ...(v.colors === "theme" && { colors: Object.fromEntries(PARTS[v.parts].map(([name], i) => [name, OWN[i]])) }) };
    return { html: segHtml(s), blade: segBlade(s) };
  },
  note: (v) => v.look === "tall" && v.parts === "six" && "A part too narrow for its share leaves it out. Point at it, and the tooltip has it.",
  show: [[1200, { parts: "six" }], [2500, { look: "thin", parts: "four" }]],
};

// ---- Meter list ----
const meters: Try = {
  room: ROOM,
  screens: true,
  tall: 270,
  start: { unit: "rm", top: "under", color: "primary" },
  options: () => [
    { id: "unit", name: "Targets in", values: [["rm", "RM"], ["kg", "kg"]] },
    { id: "top", name: "First row", values: [["under", "On its way"], ["past", "Past its target"]] },
    COLOUR,
  ],
  make: (v) => {
    const kg = v.unit === "kg";
    const rows = v.top === "past" ? TARGETS.map((r, i) => (i ? r : ([r[0], 56000, r[2]] satisfies typeof r))) : TARGETS;
    const args = [rows, kg ? "Coffee sold, November" : "Sales target, November", kg ? "" : "RM ", { suffix: kg ? " kg" : "", color: v.color === "primary" ? "" : v.color }] as const;
    return { html: metersHtml(...args), blade: metersBlade(...args) };
  },
  note: (v) => v.top === "past" && "A row past its target stops at 100%.",
  show: [[1300, { top: "past" }], [2500, { color: "success" }]],
};

// ---- Sparkline ----
const LAST = VISITS[VISITS.length - 1];
const spark: Try = {
  room: "34rem",
  tall: 290,
  start: { where: "table", days: "12", color: "" },
  options: (v) => [
    { id: "where", name: "Where", values: [["table", "In a table"], ["card", "In a card"], ["text", "Beside a number"]] },
    // The stat card draws its own.
    ...(v.where === "card"
      ? []
      : [
          { id: "days", name: "Days", values: [["7", "7"], ["12", "12"]] } satisfies TryOption,
          { id: "color", name: "Line", values: [["", "Grey"], ["primary", "Primary"], ["success", "Success"], ["danger", "Danger"]] } satisfies TryOption,
        ]),
  ],
  make: (v) => {
    if (v.where === "card") return DISPLAY_TRY.stat.make({ ...DISPLAY_TRY.stat.start, trend: "yes" });
    if (v.where === "table") return sparkTable(Number(v.days), v.color);
    const days = VISITS.slice(-Number(v.days));
    return {
      html: `<p class="mb-0">\n  <b>${LAST}</b> visits today\n  ${sparkHtml(days, "Visits", v.color)}\n</p>`,
      blade: `<p class="mb-0">\n    <b>${LAST}</b> visits today\n    <x-ui.sparkline :values="[${days.join(", ")}]" label="${sparkLabel(days, "Visits")}"${v.color && ` color="${v.color}"`} />\n</p>`,
    };
  },
  note: (v) => v.where === "card" && "The Stat card draws this one itself, with its trend option.",
  show: [[1300, { color: "primary" }], [2400, { where: "card" }], [3700, { where: "text", color: "success" }]],
};

export const CHARTS_TRY: Record<string, Try> = { "line-chart": line, "column-chart": column, "bar-chart": bar, "pie-chart": pie, "segmented-bar": segmented, "meter-list": meters, sparkline: spark };
