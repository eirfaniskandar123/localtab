import type { Try, Values } from "./forms-try";
import { AUTH_PAGES, type Auth, FLIP_LABEL, type Header, type Line, type Shell, authBlade, authHtml, dividerBlade, dividerHtml, headerBlade, headerHtml, layoutBlade, layoutHtml } from "./layout";
import { btnHtml } from "./button";

/** The playgrounds of Layout. The side panel has its own, because it opens over a page. */
const NO_YES = [["no", "None"], ["yes", "Yes"]] as const;
/** A layout is a whole page, so nothing is around it. */
const WHOLE = "<div data-spot></div>";
const words = (el: Element, of: string) => el.closest(of)?.textContent?.trim();

// ---- Page layout ----
const SAVED = "Order #1042 is saved.";
const shell = (v: Values): Shell => ({ now: v.now as Shell["now"], message: v.message === "yes" ? SAVED : undefined, button: v.button === "yes" });
const layout: Try = {
  page: WHOLE,
  room: "none",
  tall: 370,
  tallOnPhone: 500,
  screens: true,
  real: true,
  start: { now: "Orders", message: "no", button: "no" },
  options: () => [
    { id: "now", name: "Page", wide: true, values: [["Orders", "Orders"], ["Customers", "Customers"]] },
    { id: "message", name: "Message", half: true, values: NO_YES },
    { id: "button", name: "Button", half: true, values: NO_YES },
  ],
  make: (v) => ({ html: layoutHtml(shell(v)), blade: layoutBlade(shell(v)) }),
  tap: (el) => {
    const now = words(el, ".ui-nav-link");
    return now ? { now } : undefined;
  },
  flips: (el) => el.closest("button")?.getAttribute("aria-label") === FLIP_LABEL,
  note: (v) => (v.message === "yes" ? "The layout shows what your controller sends. You write nothing for it in the page." : "On a phone, the links and the light/dark switch are behind the menu button."),
  also: (v) => (v.message === "yes" ? { name: "Your controller", code: `return back()->with('success', '${SAVED}');` } : undefined),
  show: [[1200, { now: "Customers" }], [2100, { now: "Orders", message: "yes" }], [3000, { message: "no" }]],
  phone: [3900, 6900],
  clicks: [[4700, '[data-bs-toggle="collapse"]'], [6200, '[data-bs-toggle="collapse"]']],
};

// ---- Page header ----
const TITLES: Record<string, [title: string, text: string]> = { short: ["Orders", "12 waiting to ship"], long: ["Order #1042 for Aisyah Rahman", "Placed on 28 December 2026"] };
const header = (v: Values): Header => ({ title: TITLES[v.title][0], text: v.text === "yes" ? TITLES[v.title][1] : undefined, buttons: Number(v.buttons) as Header["buttons"] });
const ROWS = [["#1042", "Aisyah Rahman", "RM 184.00"], ["#1041", "Daniel Lee", "RM 62.50"]];
const pageHeader: Try = {
  page: '<div data-spot class="cx-field"></div>',
  room: "60rem",
  // On a tablet, a long title and two buttons need two rows.
  tall: 350,
  tallOnPhone: 420,
  screens: true,
  start: { title: "short", text: "yes", buttons: "2" },
  options: () => [
    { id: "buttons", name: "Buttons", wide: true, values: [["0", "None"], ["1", "One"], ["2", "Two"]] },
    { id: "title", name: "Title", half: true, values: [["short", "Short"], ["long", "Long"]] },
    { id: "text", name: "Description", half: true, values: NO_YES },
  ],
  make: (v) => ({ html: headerHtml(header(v)), blade: headerBlade(header(v)) }),
  // The page below it, to see the room it leaves.
  draw: (html) => `<div>\n${html}\n<table class="ui-table"><thead><tr><th>Order</th><th>Customer</th><th class="text-end">Total</th></tr></thead><tbody>${ROWS.map(([n, who, total]) => `<tr><td>${n}</td><td>${who}</td><td class="text-end">${total}</td></tr>`).join("")}</tbody></table>\n</div>`,
  note: (v) => v.buttons !== "0" && "Where the title and the buttons don't fit side by side, like on a phone, the buttons go under it.",
  show: [[1200, { buttons: "1" }], [2100, { title: "long" }], [3000, { buttons: "2" }]],
  phone: [4000, 6200],
};

// ---- Login page layout ----
const auth = (v: Values): Auth => ({ page: v.page as Auth["page"], foot: v.foot === "yes", wrong: v.wrong === "yes" });
const PAGE_OF = Object.fromEntries(Object.entries(AUTH_PAGES).map(([id, p]) => [p.name, id]));
const authLayout: Try = {
  page: WHOLE,
  room: "none",
  // The same for each page, so nothing below it moves. Only a sign-up with a mistake is taller.
  tall: (v) => Math.max(510, 200 + AUTH_PAGES[v.page as Auth["page"]].fields.length * 84 + (v.wrong === "yes" ? 100 : 0) + (v.foot === "yes" ? 36 : 0)),
  screens: true,
  start: { page: "login", wrong: "no", foot: "yes" },
  options: () => [
    { id: "page", name: "Page", wide: true, values: Object.entries(AUTH_PAGES).map(([id, p]) => [id, p.name] as const) },
    { id: "wrong", name: "Mistake", half: true, values: NO_YES },
    { id: "foot", name: "Footer", half: true, values: NO_YES },
  ],
  make: (v) => ({ html: authHtml(auth(v)), blade: authBlade({ ...auth(v), wrong: false }) }),
  tap: (el) => {
    const link = words(el, ".ui-auth-foot a");
    return link ? { page: PAGE_OF[link] ?? "login", wrong: "no" } : undefined;
  },
  note: (v) => (v.wrong === "yes" ? (v.page === "login" ? "Both messages show by themselves in Laravel. Don't say which of the two is wrong." : "Both messages show by themselves in Laravel. You write nothing for them in the page.") : "For a page with one small form. The card stays in the middle on every screen."),
  also: (v) => (v.wrong === "yes" && v.page === "login" ? { name: "Your controller", code: `return back()\n    ->withErrors(['email' => '${AUTH_PAGES.login.wrong}'])\n    ->onlyInput('email');` } : undefined),
  show: [[1300, { wrong: "yes" }], [2700, { page: "register", wrong: "no" }], [3900, { page: "forgot" }]],
};

// ---- Divider ----
const line = (v: Values): Line => ({ text: v.text || undefined, room: v.room || undefined });
const said = (who: string, text: string) => `<div class="d-flex gap-2 align-items-center"><span class="ui-avatar flex-shrink-0">${who}</span><span>${text}</span></div>`;
/** What stands above and below it: two parts of a card, two ways in, or messages of two days. */
const BESIDE: Record<string, [string, string]> = {
  "": ['<h2 class="ui-card-title">Order #1042</h2><p class="ui-card-text">3 items · RM 248.00</p>', '<p class="ui-card-text">Delivered to 12 Jalan Bunga.</p>'],
  or: [btnHtml({ label: "Log in", block: true }), btnHtml({ label: "Continue with Google", variant: "outline", color: "secondary", block: true })],
  Today: [said("AR", "Is my order on its way?"), said("DL", "Yes, it left this morning.")],
};
const divider: Try = {
  page: '<div data-spot class="cx-field"></div>',
  room: "24rem",
  tall: 260,
  start: { text: "or", room: "" },
  options: () => [
    { id: "text", name: "Text", values: [["", "None"], ["or", "or"], ["Today", "Today"]] },
    { id: "room", name: "Space", values: [["", "24 px"], ["my-2", "8 px"], ["my-0", "None"]] },
  ],
  make: (v) => ({ html: dividerHtml(line(v)), blade: dividerBlade(line(v)) }),
  draw: (html, v) => `<div>${BESIDE[v.text][0]}\n${html}\n${BESIDE[v.text][1]}</div>`,
  note: (v) => v.room === "my-0" && "For a card or a form that has space between its parts already.",
  show: [[1200, { text: "Today" }], [2200, { text: "" }], [3200, { room: "my-2" }]],
};

export const LAYOUT_TRY: Record<string, Try> = { layout, "page-header": pageHeader, "auth-layout": authLayout, divider };
