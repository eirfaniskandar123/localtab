import { btnBlade, btnHtml } from "./button";
import { toastHtml, toastsHtml } from "./feedback-more";
import { fieldHtml } from "./forms";
import type { Try, Values } from "./forms-try";
import { svg } from "./icons";
import { TOOLTIP_LOOK, type TooltipLook, tooltipCode } from "./tooltip";

/** The playgrounds of Feedback. What isn't in the code (closed, held open, loaded) only changes the display. */
const NO_YES = [["no", "None"], ["yes", "Yes"]] as const;
const lines = (...parts: (string | false | undefined)[]) => parts.filter((p): p is string => typeof p === "string").join("\n");
const ICONS: Record<string, string> = { info: "info", success: "check-circle", warning: "warning", danger: "warning-circle" };
const COLOURS = [["info", "Info"], ["success", "Success"], ["warning", "Warning"], ["danger", "Danger"]] as const;
/** What was closed comes back with any other choice. */
const back = (next: Values, patch: Values): Values => ("shown" in patch ? next : { ...next, shown: "yes" });
const pressed = (el: Element) => el.closest("button")?.getAttribute("aria-label") ?? el.closest("button")?.textContent?.trim();

// ---- Alert ----
const SAYS: Record<string, { title: string; text: string; button: string }> = {
  info: { title: "Shorter hours", text: "The shop closes at 3 pm on Friday.", button: "See all hours" },
  success: { title: "Order saved", text: "Aisyah gets an email with the receipt.", button: "View the order" },
  warning: { title: "Low stock", text: "Only 2 batik shirts are left.", button: "Order more" },
  danger: { title: "Payment failed", text: "The card for order #1039 was declined.", button: "Try another card" },
};
const alert: Try = {
  apart: "It stays in the page until the problem is gone.",
  tall: 210,
  room: "34rem",
  start: { color: "warning", title: "yes", button: "no", icon: "yes", close: "no", shown: "yes" },
  options: () => [
    { id: "color", name: "Colour", wide: true, values: COLOURS },
    { id: "title", name: "Title", half: true, values: NO_YES },
    { id: "button", name: "Button", half: true, values: NO_YES },
    { id: "icon", name: "Icon", half: true, values: NO_YES },
    { id: "close", name: "Close", half: true, values: NO_YES },
  ],
  fix: back,
  make: (v) => {
    const { color } = v;
    const { title, text, button } = SAYS[color];
    const [head, act, icon, close] = [v.title === "yes", v.button === "yes", v.icon === "yes", v.close === "yes"];
    const link = { label: button, variant: "link", color } as const;
    return {
      html: lines(
        `<div class="ui-alert${color === "info" ? "" : ` ui-alert-${color}`}" role="${color === "danger" ? "alert" : "status"}"${close ? ' id="shop-alert"' : ""}>`,
        icon && `  ${svg(ICONS[color])}`,
        '  <div class="ui-alert-body">',
        head && `    <p class="ui-alert-title">${title}</p>`,
        `    ${text}`,
        act && `    ${btnHtml(link)}`,
        "  </div>",
        close && `  ${btnHtml({ label: "Close", icon: "x", iconOnly: true, variant: "ghost", size: "sm", attrs: 'data-bs-dismiss="alert" data-bs-target="#shop-alert"' })}`,
        "</div>",
      ),
      blade: lines(`<x-ui.alert${color === "info" ? "" : ` color="${color}"`}${head ? ` title="${title}"` : ""}${icon ? "" : ' :icon="false"'}${close ? " dismissible" : ""}>`, `    ${text}`, act && `    ${btnBlade(link)}`, "</x-ui.alert>"),
    };
  },
  draw: (html, v) => (v.shown === "no" ? `<div class="text-center">${btnHtml({ label: "Show it again", variant: "outline" })}</div>` : html),
  tap: (el) => {
    const button = pressed(el);
    return button === "Close" ? { shown: "no" } : button === "Show it again" ? { shown: "yes" } : undefined;
  },
  note: (v) =>
    v.close === "yes"
      ? "It is closed until the page loads again. The close button works with Bootstrap's own JavaScript."
      : v.color === "danger" && "Screen readers read this one out at once. Keep it for things that are broken.",
  show: [[1200, { color: "danger" }], [2100, { button: "yes" }], [3200, { color: "success" }], [4100, { close: "yes" }], [5200, { shown: "no" }]],
};

// ---- Flash messages ----
const SENT: Record<string, readonly (readonly [name: string, color: string, text: string])[]> = {
  saved: [["success", "success", "Order #1042 is saved."]],
  both: [["success", "success", "The product is saved."], ["warning", "warning", "It has no photo yet."]],
  failed: [["error", "danger", "The order was sent already, so it can't change."]],
  news: [["info", "info", "Nothing changed, so nothing was saved."]],
  form: [["", "danger", "Please fix the 2 errors below."]],
};
const flash: Try = {
  apart: 'The <a href="/components/layout">Page layout</a> has it already. Then the message in your controller is all you write.',
  room: "34rem",
  tall: 264,
  start: { what: "saved", page: "after" },
  options: () => [
    { id: "what", name: "Message", wide: true, values: [["saved", "Saved"], ["both", "Two at once"], ["failed", "Failed"], ["news", "Info"], ["form", "Form errors"]] },
    { id: "page", name: "Page", wide: true, values: [["after", "The one that opens"], ["next", "The one after that"]] },
  ],
  fix: (next, patch) => (patch.what ? { ...next, page: "after" } : next),
  make: (v) => {
    const all = SENT[v.what].map(([, color, text]) => `<div class="ui-alert${color === "info" ? "" : ` ui-alert-${color}`}" role="${color === "danger" ? "alert" : "status"}">\n  ${svg(ICONS[color])}\n  <div class="ui-alert-body">${text}</div>\n</div>`);
    return { html: all.length > 1 ? `<div class="d-grid gap-2">\n${all.join("\n")}\n</div>` : all[0], blade: "<x-ui.flash />" };
  },
  draw: (html, v) => {
    const form = v.what === "form";
    const field = (id: string, label: string) => fieldHtml({ id, label, error: v.page === "after" ? `The ${id} field is required.` : undefined, control: (aria) => `<input type="text" id="${id}" class="ui-input${v.page === "after" ? " is-invalid" : ""}"${aria}>` });
    const page = form ? `<h2 class="h4 mb-3">New order</h2>\n<div class="d-grid gap-3">${field("name", "Name")}${field("email", "Email")}</div>` : `<h2 class="h4 mb-1">${v.what === "both" ? "Batik shirt" : "Order #1042"}</h2>\n<p class="ui-help">The page goes here.</p>`;
    return `<div>\n${v.page === "after" ? `<div class="mb-4">${html}</div>\n` : ""}${page}\n</div>`;
  },
  note: (v) => {
    if (v.page === "next") return "It shows once. Open another page, or refresh this one, and it is gone.";
    if (v.what === "form") return "After a failed validation it counts the errors by itself. You write nothing for it.";
    return "It comes from your controller. The code for that is below.";
  },
  also: (v) => (v.what === "form" ? undefined : { name: "Your controller", code: `return back()${SENT[v.what].map(([name, , text]) => `\n    ->with('${name}', ${text.includes("'") ? `"${text}"` : `'${text}'`})`).join("")};` }),
  show: [[1300, { page: "next" }], [2700, { what: "both" }], [4000, { what: "failed" }]],
};

// ---- Toast ----
const NEWS: Record<string, string> = { "": "Link copied.", success: "Order #1042 is saved.", info: "A new order came in.", warning: "Only 2 left in stock.", danger: "The photo didn't upload." };
const RECEIPT = "A receipt is on its way.";
const toast: Try = {
  page: "<div data-spot></div>",
  tall: 330,
  screens: true,
  start: { color: "success", many: "one", hides: "yes", shown: "yes" },
  options: () => [
    { id: "color", name: "Colour", wide: true, values: [["", "None"], ...COLOURS] },
    { id: "many", name: "Toasts", values: [["one", "One"], ["two", "Two"]] },
    { id: "hides", name: "Goes away", values: [["yes", "After 5 seconds"], ["no", "When closed"]] },
  ],
  fix: back,
  make: (v) => {
    const [two, hides] = [v.many === "two", v.hides === "yes"];
    const one = (color: string, text: string) => `<x-ui.toast${color && ` color="${color}"`}${two ? ' :fixed="false"' : ""}${hides ? "" : ' :autohide="false"'}>${text}</x-ui.toast>`;
    return {
      html: toastsHtml([toastHtml(v.color, NEWS[v.color]), ...(two ? [toastHtml("", RECEIPT)] : [])], hides),
      blade: two ? `<div class="ui-toasts">\n    ${one(v.color, NEWS[v.color])}\n    ${one("", RECEIPT)}\n</div>` : one(v.color, NEWS[v.color]),
    };
  },
  // The page it is on. Its script would take the toast away while you look at it.
  draw: (html, v) => `<div class="container py-4">\n<h2 class="h4 mb-1">Order #1042</h2>\n<p class="ui-help mb-3">Aisyah Rahman · RM 248.00</p>\n${btnHtml({ label: "Save order" })}\n</div>\n${v.shown === "yes" ? html.replace(/\s*<script>[^]*<\/script>/, "") : ""}`,
  tap: (el) => {
    const button = pressed(el);
    return button === "Close" ? { shown: "no" } : button === "Save order" ? { shown: "yes" } : undefined;
  },
  note: (v) => {
    if (v.shown === "no") return "Press Save order to see it again.";
    if (v.many === "two") return "Put two in one box, as in this code. On their own they share the corner, and the second covers the first.";
    return v.hides === "yes" && "On your site it goes away after 5 seconds. Here it stays, so you can look at it.";
  },
  show: [[1300, { shown: "no" }], [2300, { shown: "yes" }], [3500, { many: "two" }], [4700, { many: "one", color: "info" }]],
};

// ---- Spinner ----
const SAID: Record<string, string> = { "": "Loading…", orders: "Loading orders", prices: "Loading prices" };
const spinner: Try = {
  apart: "It takes the text colour and size around it. In a button, <code>x-ui.button loading</code> adds one for you.",
  tall: 230,
  room: "24rem",
  start: { size: "lg", color: "primary", label: "orders" },
  options: () => [
    { id: "size", name: "Size", values: [["", "As the text"], ["lg", "Large"]] },
    { id: "label", name: "Says", values: Object.entries(SAID) },
    { id: "color", name: "Colour", wide: true, values: [["", "As the text"], ["primary", "Primary"], ["success", "Success"], ["danger", "Danger"]] },
  ],
  make: (v) => {
    const [size, color] = [v.size && ` ui-spinner-${v.size}`, v.color && `ui-text-${v.color}`];
    return {
      html: `<span class="ui-spinner${size}${color && ` ${color}`}" role="status"><span class="visually-hidden">${SAID[v.label]}</span></span>`,
      blade: `<x-ui.spinner${v.size && ` size="${v.size}"`}${color && ` class="${color}"`}${v.label && ` label="${SAID[v.label]}"`} />`,
    };
  },
  // It is something small, so it stands where one is used: in a box that waits for its content.
  draw: (html) => `<div class="ui-card"><h2 class="ui-card-title">Orders</h2><div class="d-grid" style="place-items:center;height:5rem">${html}</div></div>`,
  note: (v) => `${v.size ? "It is 32 px here." : "In text of 16 px, it is 16 px."} Screen readers say “${SAID[v.label]}”.`,
  show: [[1200, { size: "" }], [2100, { size: "lg", color: "success" }], [3000, { color: "" }]],
};

// ---- Loading placeholder ----
const WIDTHS = [100, 92, 76, 88, 60, 84];
const COMMENT = ["The shirt fits very well, and", "the colours are bright. It", "came in two days, in a box", "that my cat now sleeps in.", "I would order it again."];
const skeleton: Try = {
  room: "26rem",
  tall: 230,
  start: { lines: "3", avatar: "yes", look: "loading" },
  options: () => [
    { id: "look", name: "Display", wide: true, values: [["loading", "Loading"], ["loaded", "Loaded"]] },
    { id: "lines", name: "Lines", half: true, values: ["2", "3", "4", "5"].map((n) => [n, n] as const) },
    { id: "avatar", name: "Circle", half: true, values: NO_YES },
  ],
  make: (v) => {
    const round = v.avatar === "yes";
    return {
      html: skeletonHtml(Number(v.lines), round),
      blade: `<x-ui.skeleton :lines="${v.lines}"${round ? " avatar" : ""} />`,
    };
  },
  draw: (html, v) => `<div class="ui-card">${v.look === "loading" ? html : `<div class="d-flex gap-3">${v.avatar === "yes" ? '<span class="ui-avatar flex-shrink-0">AR</span>' : ""}<div style="font-size:.875rem;line-height:1.4">${COMMENT.slice(0, Number(v.lines)).join("<br>")}</div></div>`}</div>`,
  note: (v) => (v.look === "loaded" ? "The comment takes the place of the placeholder. You do that in your own script, Livewire or htmx." : "Give it as many lines as the text will have, and the page hardly moves when the text arrives."),
  show: [[1700, { look: "loaded" }], [3000, { look: "loading", lines: "2" }], [4300, { look: "loaded" }]],
};
function skeletonHtml(n: number, avatar: boolean) {
  const bars = Array.from({ length: n }, (_, i) => `<span class="ui-skeleton" style="width: ${WIDTHS[i % WIDTHS.length]}%"></span>`);
  return lines(
    '<div class="d-flex gap-3" role="status">\n  <span class="visually-hidden">Loading…</span>',
    avatar && '  <span class="ui-skeleton ui-skeleton-circle flex-shrink-0" aria-hidden="true"></span>',
    '  <div class="d-grid gap-2 flex-grow-1" aria-hidden="true">',
    ...bars.map((b) => `    ${b}`),
    "  </div>\n</div>",
  );
}

// ---- Tooltip ----
const HINTS: Record<string, string> = { short: TOOLTIP_LOOK.hint, long: "Copies the link to your shop, ready to paste in a message" };
const beside = (v: Values) => v.placement === "left" || v.placement === "right";
const lookOf = (v: Values): TooltipLook => ({ ...TOOLTIP_LOOK, placement: v.placement as TooltipLook["placement"], align: v.align as TooltipLook["align"], size: v.size as TooltipLook["size"], arrow: v.arrow === "yes", transition: v.transition as TooltipLook["transition"], background: v.color, hint: HINTS[v.hint] });
const tooltip: Try = {
  // On a phone there is less room for the hint, so the button stands at the other side.
  page: '<style>.cx-tip{width:100%;display:flex;justify-content:center}@media(max-width:480px){.cx-tip{--ui-tooltip-width:9.5rem}.cx-tip[data-side=left]{justify-content:flex-end}.cx-tip[data-side=right]{justify-content:flex-start}}</style><div data-spot class="cx-field"></div>',
  middle: true,
  tall: 270,
  tallOnPhone: 330,
  start: { placement: "top", align: "center", size: "sm", color: "", hint: "short", arrow: "yes", transition: "slide", held: "yes" },
  options: (v) => [
    { id: "placement", name: "Side", values: [["top", "Top"], ["right", "Right"], ["bottom", "Bottom"], ["left", "Left"]] },
    { id: "align", name: "Lined up", values: beside(v) ? [["start", "Top"], ["center", "Middle"], ["end", "Bottom"]] : [["start", "Left"], ["center", "Middle"], ["end", "Right"]] },
    { id: "color", name: "Colour", wide: true, values: [["", "Dark"], ["light", "Light"], ["primary", "Primary"], ["success", "Success"], ["danger", "Danger"]] },
    { id: "size", name: "Text", values: [["sm", "12 px"], ["md", "14 px"], ["lg", "16 px"]] },
    { id: "transition", name: "Comes in", values: [["slide", "Slide"], ["fade", "Fade"], ["grow", "Grow"], ["none", "At once"]] },
    { id: "hint", name: "Hint", half: true, values: [["short", "Short"], ["long", "Long"]] },
    { id: "arrow", name: "Arrow", half: true, values: NO_YES },
    { id: "held", name: "Display", wide: true, values: [["yes", "Held open"], ["no", "On hover"]] },
  ],
  // Held open, there is nothing to see of how it comes in.
  fix: (next, patch) => (patch.transition ? { ...next, held: "no" } : next),
  make: (v) => tooltipCode(lookOf(v)),
  draw: (html, v) => `<div class="cx-tip" data-side="${v.placement}">${v.held === "yes" ? html.replace('class="ui-tooltip', 'class="ui-tooltip ui-tooltip-open') : html}</div>`,
  note: (v) => (v.held === "no" ? "Point at the button, or go to it with Tab. On a phone, tap it." : (beside(v) || v.hint === "long") && `${beside(v) ? "A phone has little room beside a button, so top or bottom fits better there. " : ""}A hint gets up to 256 px wide. For a narrower one on phones, set --ui-tooltip-width in your own CSS, as this display does.`),
  show: [[1100, { placement: "right" }], [1900, { placement: "bottom" }], [2700, { placement: "left" }], [3500, { placement: "top", color: "primary" }]],
};

export const FEEDBACK_TRY: Record<string, Try> = { alert, flash, toast, spinner, skeleton, tooltip };
