import { fieldHtml } from "./forms";
import { dateHtml, rangeDatesHtml, timeHtml } from "./forms-dates";
import { fileHtml, rangeHtml } from "./forms-more";
import { colourHtml } from "./forms-v2";
import { esc } from "./types";

/** What is chosen in a playground: a value for each of its options. */
export type Values = Record<string, string>;
export interface TryOption {
  id: string;
  name: string;
  values: readonly (readonly [value: string, name: string])[];
  /** Short enough to share a row with its neighbour on a phone. */
  half?: boolean;
  /** Too many choices for half a row. */
  wide?: boolean;
  /** Colours of the theme, picked by eye. */
  colour?: boolean;
  /** About what it does on a phone, so picking one shows it on a phone. */
  onPhone?: boolean;
}
export interface Try {
  options: (v: Values) => TryOption[];
  /** What it starts with. It is the first example of the component. */
  start: Values;
  /** It starts with something else than the first example, which stays in the list. This is said about it instead. */
  apart?: string;
  /** Choices that need another one: the state "Error" with an empty first choice, or RM beside a price. */
  fix?: (next: Values, patch: Values) => Values;
  make: (v: Values) => { html: string; blade: string };
  /** What is drawn, where that can't be what the code says: a photo that is on your site, or a table around its toolbar. */
  draw?: (html: string, v: Values) => string;
  /** A click or a change in the display that is one of its options too: the next page, or a filter that goes. */
  tap?: (el: Element, v: Values) => Values | undefined;
  /** A click in the display that switches light and dark. */
  flips?: (el: Element) => boolean;
  /** The same for a group that opens and closes by itself. */
  toggled?: (open: boolean) => Values;
  /** The page around it, with an empty data-spot where it goes. Without it: a form as wide as `room`. */
  page?: string;
  /** How wide it gets, 28rem without it. */
  room?: string;
  /** Something small, in the middle of the display. */
  middle?: boolean;
  /** An icon, or something like it, and its words: drawn larger, with their sizes and the gap between them. This is what to call it. */
  sizes?: string;
  /** Something to know about the choice. */
  note?: (v: Values) => string | false;
  /** Code that goes with it in another file, like the controller that sends the message. */
  also?: (v: Values) => { name: string; code: string } | undefined;
  /** What it shows by itself, once. Then it goes back to the start. */
  show: [ms: number, patch: Values][];
  /** And what it clicks by itself, in the display. */
  clicks?: [ms: number, selector: string][];
  /** Or what it does there by itself, with what is drawn: the mouse that goes over a chart. */
  play?: [ms: number, (spot: Element) => void][];
  /** When it shows itself on a phone, and when on the desktop again. */
  phone?: [from: number, to: number];
  /** The height of its frame. A calendar or a list needs room below its field. */
  tall: number | ((v: Values) => number);
  tallOnPhone?: number | ((v: Values) => number);
  /** What opens, for its own option: a list, a calendar, a menu. */
  opens?: string | ((v: Values) => string | false);
  /** That option shares a row with the next one on a phone. */
  opensHalf?: boolean;
  /** It changes with the width of the screen. */
  screens?: boolean;
  /** Its desktop is as wide as a real one, drawn smaller. For what changes at a width the column doesn't have. */
  real?: boolean;
}

const NORMAL = ["normal", "Normal"] as const;
const HINT = ["hint", "Hint"] as const;
const ERROR = ["error", "Error"] as const;
const DISABLED = ["disabled", "Disabled"] as const;
const STATE: TryOption = { id: "state", name: "State", values: [NORMAL, HINT, ERROR, DISABLED] };
const ON_OFF = [["no", "None"], ["yes", "Yes"]] as const;

/** Its hint, its error, or that it is off. */
const say = (v: Values, hint: string, error: string) => ({ help: v.state === "hint" ? hint : undefined, error: v.state === "error" ? error : undefined, off: v.state === "disabled" });
type Said = ReturnType<typeof say>;
const words = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
const attr = (name: string, value?: string) => value !== undefined && `${name}="${esc(value)}"`;
/** The hint and "disabled" go beside the rest. The error has a line of its own. */
const ends = (s: Said) => [attr("help", s.help), s.off && "disabled"] as const;
const tag = (name: string, first: string, ...lines: (string | false | undefined)[]) => `<x-ui.${name} ${[first, ...lines].filter(Boolean).join("\n    ")} />`;
const off = (s: Said) => (s.off ? " disabled" : "");
const bad = (s: Said) => (s.error ? " is-invalid" : "");

// ---- Text field ----
const KINDS: Record<string, { id: string; label: string; type: string; value: string; hint: string; error: string; wrong?: string }> = {
  text: { id: "name", label: "Name", type: "text", value: "Aisyah Rahman", hint: "The name on the parcel.", error: "The name field is required." },
  email: { id: "email", label: "Email", type: "email", value: "", hint: "We send the receipt here.", error: "The email field must be a valid email address.", wrong: "aisyah@" },
  password: { id: "password", label: "Password", type: "password", value: "", hint: "At least 8 characters.", error: "The password field must be at least 8 characters." },
  date: { id: "delivery_date", label: "Delivery date", type: "date", value: "", hint: "Any day from tomorrow.", error: "The delivery date field is required." },
  number: { id: "quantity", label: "Quantity", type: "number", value: "2", hint: "Up to 10 in one order.", error: "The quantity field must be at least 1.", wrong: "0" },
  before: { id: "price", label: "Price", type: "number", value: "128.00", hint: "Without delivery.", error: "The price field must be at least 1.", wrong: "0" },
  after: { id: "weight", label: "Weight", type: "number", value: "1.5", hint: "With the box.", error: "The weight field is required." },
};
const input: Try = {
  tall: 190,
  start: { type: "text", side: "none", size: "md", state: "normal" },
  options: () => [
    STATE,
    { id: "type", name: "Type", values: [["text", "Text"], ["email", "Email"], ["password", "Password"], ["number", "Number"], ["date", "Date"]] },
    { id: "side", name: "Beside it", values: [["none", "Nothing"], ["before", "RM"], ["after", "kg"]] },
    { id: "size", name: "Size", values: [["sm", "Small"], ["md", "Normal"], ["lg", "Large"]] },
  ],
  // A currency or a unit goes with a number.
  fix: (next, patch) => (patch.side && patch.side !== "none" ? { ...next, type: "number" } : patch.type && patch.type !== "number" ? { ...next, side: "none" } : next),
  make: (v) => {
    const k = KINDS[v.side === "none" ? v.type : v.side];
    const s = say(v, k.hint, k.error);
    const value = s.error ? (k.wrong ?? "") : k.value;
    const [before, after] = [v.side === "before" ? "RM" : undefined, v.side === "after" ? "kg" : undefined];
    const size = v.size === "md" ? undefined : v.size;
    const field = (aria: string) => `<input type="${k.type}" id="${k.id}" name="${k.id}" value="${esc(value)}" class="ui-input${size ? ` ui-input-${size}` : ""}${bad(s)}"${off(s)}${aria}>`;
    const control = (aria: string) =>
      before || after ? ['<div class="ui-input-group">', before && `    <span class="ui-input-addon">${before}</span>`, `    ${field(aria)}`, after && `    <span class="ui-input-addon">${after}</span>`, "  </div>"].filter(Boolean).join("\n") : field(aria);
    return {
      html: fieldHtml({ id: k.id, label: k.label, control, ...s }),
      blade: tag("input", words(attr("name", k.id), attr("label", k.label), k.type !== "text" && attr("type", k.type), attr("prefix", before), attr("suffix", after), !!value && attr("value", value), attr("size", size), ...ends(s)), attr("error", s.error)),
    };
  },
  show: [[1400, { type: "number", side: "before" }], [2700, { state: "error" }]],
};

// ---- Text area ----
const textarea: Try = {
  tall: 300,
  start: { rows: "3", state: "hint" },
  options: () => [{ id: "rows", name: "Rows", values: [["2", "2"], ["3", "3"], ["6", "6"]] }, STATE],
  make: (v) => {
    const s = say(v, "Only your team sees this.", "The notes field is required.");
    return {
      html: fieldHtml({ id: "notes", label: "Notes", control: (aria) => `<textarea id="notes" name="notes" rows="${v.rows}" class="ui-input${bad(s)}"${off(s)}${aria}></textarea>`, ...s }),
      blade: tag("textarea", words('name="notes" label="Notes"', attr("rows", v.rows), ...ends(s)), attr("error", s.error)),
    };
  },
  show: [[1400, { rows: "6" }], [2700, { state: "error" }]],
};

// ---- Dropdown ----
const option = (value: string, text: string, picked = false, extra = "") => `    <option value="${value}"${extra}${picked ? " selected" : ""}>${text}</option>`;
const select: Try = {
  tall: 190,
  start: { first: "yes", state: "normal" },
  options: () => [{ id: "first", name: "Empty line", values: [["yes", "With"], ["no", "Without"]] }, STATE],
  // Without an empty first choice something is always chosen, so there is nothing to forget.
  fix: (next, patch) => (patch.state === "error" ? { ...next, first: "yes" } : patch.first === "no" && next.state === "error" ? { ...next, state: "normal" } : next),
  make: (v) => {
    const s = say(v, "The customer gets an email when it changes.", "Choose a status.");
    const chosen = s.error ? "" : "paid";
    const rows = [["pending", "Pending"], ["paid", "Paid"], ["shipped", "Shipped"]];
    return {
      html: fieldHtml({
        id: "status",
        label: "Status",
        control: (aria) => [`<select id="status" name="status" class="ui-input${bad(s)}"${off(s)}${aria}>`, v.first === "yes" && option("", "Choose a status"), ...rows.map(([value, text]) => option(value, text, value === chosen)), "  </select>"].filter(Boolean).join("\n"),
        ...s,
      }),
      blade: tag("select", words('name="status" label="Status"', v.first === "yes" && 'placeholder="Choose a status"'), words(`:options="['pending' => 'Pending', 'paid' => 'Paid', 'shipped' => 'Shipped']"`, !!chosen && attr("value", chosen), ...ends(s)), attr("error", s.error)),
    };
  },
  show: [[1400, { state: "hint" }], [2700, { state: "error" }]],
};

// ---- Checkbox and switch ----
const TICKED = [["none", "None"], ["first", "First"], ["both", "Both"]] as const;
const box = (kind: "check" | "switch", name: string, label: string, on: boolean, disabled: boolean, extra = "") => `<label class="ui-${kind}"><input type="checkbox"${kind === "switch" ? ' role="switch"' : ""} name="${name}" value="1"${on ? " checked" : ""}${disabled ? " disabled" : ""}${extra}> ${label}</label>`;
const boxBlade = (kind: "checkbox" | "switch", name: string, label: string, on: boolean, disabled: boolean, error?: string) => `<x-ui.${kind} ${words(attr("name", name), attr("label", label), on && "checked", disabled && "disabled", attr("error", error))} />`;
const checkbox: Try = {
  tall: 170,
  start: { ticked: "first", state: "normal" },
  options: () => [
    { id: "ticked", name: "Ticked", values: TICKED },
    { id: "state", name: "State", values: [NORMAL, ERROR, DISABLED] },
  ],
  fix: (next, patch) => (patch.state === "error" && next.ticked === "both" ? { ...next, ticked: "first" } : patch.ticked === "both" && next.state === "error" ? { ...next, state: "normal" } : next),
  make: (v) => {
    const [one, two, no] = [v.ticked !== "none", v.ticked === "both", v.state === "disabled"];
    const error = v.state === "error" ? "Please agree to the terms to continue." : undefined;
    const second = error
      ? `<div class="d-grid gap-1">\n    ${box("check", "terms", "I agree to the terms", false, false, ' class="is-invalid" aria-invalid="true" aria-describedby="terms-error"')}\n    <p id="terms-error" class="ui-error">${error}</p>\n  </div>`
      : box("check", "newsletter", "Send me offers", two, no);
    return {
      html: `<div class="d-grid gap-2">\n  ${box("check", "gift_wrap", "Gift wrap this order", one, no)}\n  ${second}\n</div>`,
      blade: `${boxBlade("checkbox", "gift_wrap", "Gift wrap this order", one, no)}\n${error ? boxBlade("checkbox", "terms", "I agree to the terms", false, false, error) : boxBlade("checkbox", "newsletter", "Send me offers", two, no)}`,
    };
  },
  show: [[1300, { ticked: "both" }], [2500, { ticked: "first", state: "error" }]],
};
const toggle: Try = {
  tall: 150,
  start: { ticked: "first", state: "normal" },
  options: () => [
    { id: "ticked", name: "On", values: TICKED },
    { id: "state", name: "State", values: [NORMAL, DISABLED] },
  ],
  make: (v) => {
    const [one, two, no] = [v.ticked !== "none", v.ticked === "both", v.state === "disabled"];
    return {
      html: `<div class="d-grid gap-2">\n  ${box("switch", "email_receipts", "Email receipts", one, no)}\n  ${box("switch", "sms_updates", "SMS updates", two, no)}\n</div>`,
      blade: `${boxBlade("switch", "email_receipts", "Email receipts", one, no)}\n${boxBlade("switch", "sms_updates", "SMS updates", two, no)}`,
    };
  },
  show: [[1300, { ticked: "both" }], [2300, { ticked: "none" }]],
};

// ---- Radio group ----
const radio: Try = {
  tall: 210,
  start: { layout: "stacked", state: "normal" },
  options: () => [{ id: "layout", name: "Choices", values: [["stacked", "Below each other"], ["row", "In a row"]] }, STATE],
  make: (v) => {
    const row = v.layout === "row";
    const [name, label] = row ? ["size", "Size"] : ["delivery", "Delivery"];
    const rows = row ? [["s", "S"], ["m", "M"], ["l", "L"], ["xl", "XL"]] : [["standard", "Standard, 3 to 5 days"], ["express", "Express, next day"]];
    const s = say(v, row ? "Between two sizes? Take the larger one." : "Orders before 3 pm go out today.", row ? "Choose a size." : "Choose how to send it.");
    const chosen = s.error ? "" : row ? "m" : "standard";
    const lines = rows.map(([value, text]) => `<label class="ui-check"><input type="radio" name="${name}" value="${value}"${value === chosen ? " checked" : ""}${s.error ? ' class="is-invalid"' : ""}> ${text}</label>`);
    return {
      html: [
        `<fieldset class="ui-field"${off(s)}${s.error ? ` aria-describedby="${name}-error"` : ""}>`,
        `  <legend class="ui-label">${label}</legend>`,
        ...(row ? ['  <div class="d-flex flex-wrap gap-3">', ...lines.map((l) => `    ${l}`), "  </div>"] : lines.map((l) => `  ${l}`)),
        s.help && `  <p class="ui-help">${s.help}</p>`,
        s.error && `  <p id="${name}-error" class="ui-error">${s.error}</p>`,
        "</fieldset>",
      ]
        .filter(Boolean)
        .join("\n"),
      blade: row
        ? tag("radio", words(`name="size" label="Size" inline :options="['s' => 'S', 'm' => 'M', 'l' => 'L', 'xl' => 'XL']"`, !!chosen && attr("value", chosen), ...ends(s)), attr("error", s.error))
        : tag("radio", 'name="delivery" label="Delivery"', words(`:options="['standard' => 'Standard, 3 to 5 days', 'express' => 'Express, next day']"`, !!chosen && attr("value", chosen), ...ends(s)), attr("error", s.error)),
    };
  },
  show: [[1400, { layout: "row" }], [2700, { state: "error" }]],
};

// ---- File upload ----
const file: Try = {
  tall: 300,
  start: { takes: "pictures", preview: "yes", state: "hint" },
  options: () => [
    { id: "takes", name: "Takes", half: true, values: [["pictures", "Pictures"], ["pdf", "PDF"]] },
    { id: "preview", name: "Preview", half: true, values: ON_OFF },
    STATE,
  ],
  // Only a picture can be shown before it is sent.
  fix: (next, patch) => (patch.takes === "pdf" ? { ...next, preview: "no" } : patch.preview === "yes" ? { ...next, takes: "pictures" } : next),
  make: (v) => {
    const pdf = v.takes === "pdf";
    const o = pdf ? { id: "invoice", label: "Invoice", accept: ".pdf" } : { id: "photo", label: "Product photo", accept: "image/*" };
    const s = say(v, pdf ? "One PDF, up to 5 MB." : "JPG or PNG, up to 2 MB.", pdf ? "The invoice must be a PDF." : "The photo must not be larger than 2 MB.");
    const preview = v.preview === "yes";
    return {
      html: fileHtml({ ...o, preview, ...s }),
      blade: tag("file", words(attr("name", o.id), attr("label", o.label), attr("accept", o.accept), preview && "preview", ...ends(s)), attr("error", s.error)),
    };
  },
  show: [[1400, { takes: "pdf", preview: "no" }], [2700, { state: "error" }]],
};

// ---- Range slider ----
const range: Try = {
  tall: 160,
  start: { step: "5", max: "50", state: "normal" },
  options: () => [
    { id: "step", name: "Step", half: true, values: [["1", "1"], ["5", "5"], ["10", "10"]] },
    { id: "max", name: "Up to", half: true, values: [["50", "50"], ["100", "100"]] },
    { id: "state", name: "State", values: [NORMAL, HINT, DISABLED] },
  ],
  make: (v) => {
    const s = say(v, "Ask your manager above 30%.", "");
    const value = v.step === "10" ? "20" : "15";
    return {
      html: rangeHtml({ step: v.step, max: v.max, value, ...s }),
      blade: tag("range", words('name="discount" label="Discount (%)" min="0"', attr("max", v.max), attr("step", v.step), attr("value", value), ...ends(s))),
    };
  },
  show: [[1400, { max: "100" }], [2600, { state: "hint" }]],
};

// ---- Select menu ----
type Line = [value: string, text: string, extra?: string];
interface List {
  id: string;
  label: string;
  empty: string;
  value: string;
  hint: string;
  error: string;
  groups: [name: string | null, Line[]][];
  options: string;
}
const LISTS: Record<string, List> = {
  dots: {
    id: "status",
    label: "Status",
    empty: "Choose a status",
    value: "pending",
    hint: "The customer gets an email when it changes.",
    error: "Choose a status.",
    groups: [[null, [["paid", "Paid", ' data-dot="success"'], ["pending", "Pending", ' data-dot="warning"'], ["refunded", "Refunded", ' data-dot="secondary"'], ["failed", "Failed", ' data-dot="danger"']]]],
    options: `[\n    'paid' => ['text' => 'Paid', 'dot' => 'success'],\n    'pending' => ['text' => 'Pending', 'dot' => 'warning'],\n    'refunded' => ['text' => 'Refunded', 'dot' => 'secondary'],\n    'failed' => ['text' => 'Failed', 'dot' => 'danger'],\n]`,
  },
  groups: {
    id: "courier",
    label: "Courier",
    empty: "Choose a courier",
    value: "jnt",
    hint: "The price is for one parcel.",
    error: "Choose how to send it.",
    groups: [
      ["Next day", [["poslaju", "Pos Laju", ' data-note="RM 8.00"'], ["jnt", "J&amp;T Express", ' data-note="RM 6.50"']]],
      ["2 to 4 days", [["ninjavan", "Ninja Van", ' data-note="RM 5.90"'], ["citylink", "City-Link", ' data-note="RM 5.50"']]],
    ],
    options: `[\n    'Next day' => [\n        'poslaju' => ['text' => 'Pos Laju', 'note' => 'RM 8.00'],\n        'jnt' => ['text' => 'J&T Express', 'note' => 'RM 6.50'],\n    ],\n    '2 to 4 days' => [\n        'ninjavan' => ['text' => 'Ninja Van', 'note' => 'RM 5.90'],\n        'citylink' => ['text' => 'City-Link', 'note' => 'RM 5.50'],\n    ],\n]`,
  },
  search: {
    id: "country",
    label: "Country",
    empty: "Choose a country",
    value: "",
    hint: "Where the parcel goes.",
    error: "Choose a country.",
    groups: [[null, [["MY", "Malaysia"], ["SG", "Singapore"], ["ID", "Indonesia"], ["TH", "Thailand"], ["BN", "Brunei"], ["PH", "Philippines"], ["VN", "Vietnam"]]]],
    options: "['MY' => 'Malaysia', 'SG' => 'Singapore', 'ID' => 'Indonesia', 'TH' => 'Thailand', 'BN' => 'Brunei', 'PH' => 'Philippines', 'VN' => 'Vietnam']",
  },
};
const selectMenu: Try = {
  tall: 450,
  opens: "List",
  start: { list: "dots", state: "normal" },
  options: () => [{ id: "list", name: "Choices", values: [["dots", "With dots"], ["groups", "In groups"], ["search", "With search"]] }, STATE],
  make: (v) => {
    const l = LISTS[v.list];
    const s = say(v, l.hint, l.error);
    const value = s.error ? "" : l.value;
    const search = v.list === "search";
    const lines = l.groups.flatMap(([name, rows]) => (name ? [`    <optgroup label="${name}">`, ...rows.map(([id, text, extra]) => `  ${option(id, text, id === value, extra)}`), "    </optgroup>"] : rows.map(([id, text, extra]) => option(id, text, id === value, extra))));
    const first = words(attr("name", l.id), attr("label", l.label), value ? attr("value", value) : attr("placeholder", l.empty), search && "search");
    const options = words(`:options="${l.options}"`, ...ends(s));
    return {
      html: fieldHtml({
        id: l.id,
        label: l.label,
        control: (aria) => [`<select id="${l.id}" name="${l.id}" class="ui-input${bad(s)}" data-ui-select${search ? " data-search" : ""}${off(s)}${aria}>`, !value && option("", l.empty), ...lines, "  </select>"].filter(Boolean).join("\n"),
        ...s,
      }),
      blade: search ? tag("select-menu", first, options, attr("error", s.error)) : tag("select-menu", `${first} ${options}`, attr("error", s.error)),
    };
  },
  // Not the one with search: typing starts at once there, and a phone would bring up its keyboard.
  show: [[2600, { list: "groups" }]],
};

// ---- Colour field ----
const SWATCHES: Record<string, string[] | undefined> = { theme: ["primary", "secondary", "success", "danger", "warning", "info"], own: ["primary", "success", "danger", "#db2777", "#0f172a"] };
const colour: Try = {
  tall: 210,
  start: { swatches: "none", state: "normal" },
  options: () => [
    { id: "swatches", name: "Swatches", values: [["none", "None"], ["theme", "Your theme"], ["own", "Your own list"]] },
    { id: "state", name: "State", values: [NORMAL, HINT, ERROR] },
  ],
  make: (v) => {
    const s = say(v, "Used on your receipts.", "Enter a colour code like #db2777.");
    const value = s.error ? "#12" : "#0f766e";
    return {
      html: colourHtml({ id: "brand", label: "Brand colour", value, swatches: SWATCHES[v.swatches], ...s }),
      blade: tag("colour-field", words('name="brand" label="Brand colour"', attr("value", value), v.swatches === "theme" && "swatches", ...ends(s)), v.swatches === "own" && `:swatches="['primary', 'success', 'danger', '#db2777', '#0f172a']"`, attr("error", s.error)),
    };
  },
  show: [[1400, { swatches: "theme" }], [2700, { swatches: "own" }]],
};

// ---- Date picker ----
const date: Try = {
  tall: 530,
  tallOnPhone: 490,
  opens: "Calendar",
  opensHalf: true,
  screens: true,
  start: { pick: "day", limits: "no", state: "normal" },
  options: (v) => [
    { id: "limits", name: "Limits", half: true, values: [["no", "None"], ["yes", "30 days"]] },
    { id: "pick", name: "Pick", values: [["day", "One day"], ["range", "First and last day"]] },
    { ...STATE, values: v.pick === "range" ? [NORMAL, HINT, ERROR] : STATE.values },
  ],
  fix: (next) => (next.pick === "range" && next.state === "disabled" ? { ...next, state: "normal" } : next),
  make: (v) => {
    const limits = v.limits === "yes" ? { min: "2026-12-17", max: "2027-01-15" } : {};
    const limit = v.limits === "yes" && ':min="now()->addDay()" :max="now()->addDays(30)"';
    if (v.pick === "range") {
      const s = say(v, "You can check in from 3 pm.", "Pick your first and last day.");
      const [value, end] = s.error ? ["", ""] : ["2026-12-18", "2026-12-21"];
      return {
        html: rangeDatesHtml({ value, end, ...limits, ...s }),
        blade: tag("date-picker", 'range label="Stay"', 'name="check_in" end-name="check_out"', !!value && `${attr("value", value)} ${attr("end-value", end)}`, words(limit, ...ends(s)), attr("error", s.error)),
      };
    }
    const s = say(v, "It shows on the invoice.", "Pick a due date.");
    const value = s.error ? "" : "2026-12-18";
    return {
      html: dateHtml({ id: "due_date", label: "Due date", value, ...limits, ...s }),
      blade: tag("date-picker", words('name="due_date" label="Due date"', !!value && attr("value", value), ...ends(s)), limit, attr("error", s.error)),
    };
  },
  show: [[2600, { pick: "range" }]],
};

// ---- Time picker ----
const time: Try = {
  tall: 400,
  opens: "Counters",
  opensHalf: true,
  start: { clock: "own", times: "no", step: "5", state: "normal" },
  options: () => [
    { id: "times", name: "Quick times", half: true, values: ON_OFF },
    { id: "clock", name: "Clock", values: [["own", "The visitor's"], ["12", "12 hours"], ["24", "24 hours"]] },
    { id: "step", name: "+ and − by", values: [["5", "5 min"], ["15", "15 min"], ["30", "30 min"]] },
    STATE,
  ],
  make: (v) => {
    const s = say(v, "The doors open 15 minutes before.", "Choose a time after 9 am.");
    const [step, times, clock] = [v.step !== "5" && v.step, v.times === "yes", v.clock !== "own" && (v.clock === "12" ? "true" : "false")];
    const value = s.error ? "08:00" : "09:30";
    return {
      html: timeHtml({ id: "starts_at", label: "Starts at", value, data: `${step ? ` data-step="${step}"` : ""}${times ? ' data-times="09:00,12:00,15:00,18:00"' : ""}${clock ? ` data-hour12="${clock}"` : ""}`, ...s }),
      blade: tag("time-picker", words('name="starts_at" label="Starts at"', attr("value", value), !!step && attr("step", step), clock && `:hour12="${clock}"`, ...ends(s)), times && `:times="['09:00', '12:00', '15:00', '18:00']"`, attr("error", s.error)),
    };
  },
  show: [[2400, { times: "yes" }]],
};

/** The form inputs with a playground, by component. The search box has nothing to choose. */
export const FORMS_TRY: Record<string, Try> = { input, textarea, select, checkbox, switch: toggle, radio, file, range, "select-menu": selectMenu, "colour-field": colour, "date-picker": date, "time-picker": time };
