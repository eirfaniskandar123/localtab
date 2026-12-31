import { btnHtml } from "./button";
import { sparkLabel } from "./charts";
import { FAQ, accItem } from "./display-more";
import { stack } from "./forms";
import type { Try, TryOption, Values } from "./forms-try";
import { svg } from "./icons";
import { phoneTable } from "./table-mobile";
import { esc } from "./types";

/** The playgrounds of Data display. Each starts with the component's first example, or says that it stands apart. */
const NO_YES = [["no", "None"], ["yes", "Yes"]] as const;
const THEME = [["primary", "Primary"], ["secondary", "Secondary"], ["success", "Success"], ["warning", "Warning"], ["danger", "Danger"], ["info", "Info"]] as const;
const COLOUR: TryOption = { id: "color", name: "Colour", values: THEME, colour: true };
/** Lines, without the ones that are off. */
const lines = (...parts: (string | false | undefined)[]) => parts.filter((p): p is string => typeof p === "string").join("\n");
const words = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
const inner = (code: string, by = 4) => code.replace(/^(?=.)/gm, " ".repeat(by));
/** A component with something in it, or closed at once without. */
const tag = (name: string, attrs: string, body = "") => (body ? `<x-ui.${name}${attrs && ` ${attrs}`}>\n${inner(body)}\n</x-ui.${name}>` : `<x-ui.${name} ${attrs} />`);
const cls = (base: string, color: string) => (color === "primary" ? base : `${base} ${base}-${color}`);

// ---- Card ----
const card: Try = {
  tall: 260,
  start: { aside: "no", buttons: "yes", acts: "box" },
  options: () => [
    { id: "aside", name: "Beside title", half: true, values: [["no", "None"], ["yes", "Badge"]] },
    { id: "buttons", name: "Buttons", half: true, values: NO_YES },
    { id: "acts", name: "The card is", values: [["box", "A box"], ["link", "One link"]] },
  ],
  // A card that is one link can't hold buttons.
  fix: (next, patch) => (patch.acts === "link" ? { ...next, buttons: "no" } : patch.buttons === "yes" ? { ...next, acts: "box" } : next),
  make: (v) => {
    const [aside, buttons, link] = [v.aside === "yes", v.buttons === "yes", v.acts === "link"];
    const text = link ? "Open the order to change the address." : "3 items · Aisyah Rahman · RM 248.00";
    const box = link ? "a" : "div";
    return {
      html: lines(
        `<${box}${link ? ' href="/orders/1042"' : ""} class="ui-card${link ? " ui-card-link" : ""}" style="max-width: 24rem">`,
        aside ? `  <div class="ui-card-header">\n    <h3 class="ui-card-title">Order #1042</h3>\n    <span class="ui-badge ui-badge-success ui-badge-dot">Paid</span>\n  </div>` : `  <h3 class="ui-card-title">Order #1042</h3>`,
        `  <p class="ui-card-text">${text}</p>`,
        buttons && `  <div class="ui-card-footer">\n    ${btnHtml({ label: "View order", size: "sm" })}\n    ${btnHtml({ label: "Print", size: "sm", variant: "ghost" })}\n  </div>`,
        `</${box}>`,
      ),
      blade: tag(
        "card",
        words(link && 'href="/orders/1042"', `title="Order #1042" description="${text}" style="max-width: 24rem"`),
        lines(
          aside && `<x-slot:aside><x-ui.badge color="success" dot>Paid</x-ui.badge></x-slot:aside>`,
          buttons && `<x-slot:footer>\n    <x-ui.button size="sm">View order</x-ui.button>\n    <x-ui.button size="sm" variant="ghost">Print</x-ui.button>\n</x-slot:footer>`,
        ),
      ),
    };
  },
  show: [[1400, { aside: "yes" }], [2700, { acts: "link", buttons: "no" }]],
};

// ---- Badge ----
const STATUS: Record<string, string> = { primary: "Featured", secondary: "Pending", success: "Paid", warning: "Late", danger: "Failed", info: "New" };
const badge: Try = {
  apart: "Its colour says what kind of status it is, and its style how much it stands out.",
  tall: 200,
  page: '<div class="cx-field"><div class="ui-card"><div class="ui-card-header"><h3 class="ui-card-title">Order #1042</h3><span data-spot></span></div><p class="ui-card-text">3 items · Aisyah Rahman · RM 248.00</p></div></div>',
  start: { color: "success", style: "soft", dot: "no" },
  options: () => [
    COLOUR,
    { id: "style", name: "Style", values: [["soft", "Soft"], ["solid", "Solid"], ["outline", "Outline"]] },
    { id: "dot", name: "Dot", values: NO_YES },
  ],
  make: (v) => {
    const [text, dot] = [STATUS[v.color], v.dot === "yes"];
    return {
      html: `<span class="ui-badge${v.style === "soft" ? "" : ` ui-badge-${v.style}`}${v.color === "primary" ? "" : ` ui-badge-${v.color}`}${dot ? " ui-badge-dot" : ""}">${text}</span>`,
      blade: `<x-ui.badge${v.style === "soft" ? "" : ` variant="${v.style}"`}${v.color === "primary" ? "" : ` color="${v.color}"`}${dot ? " dot" : ""}>${text}</x-ui.badge>`,
    };
  },
  show: [[1300, { style: "solid" }], [2300, { color: "danger" }], [3300, { style: "soft", dot: "yes" }]],
};

// ---- Progress bar ----
const progress: Try = {
  tall: 150,
  start: { value: "80", color: "primary", label: "yes" },
  options: () => [
    { id: "value", name: "Done", values: [["20", "20%"], ["50", "50%"], ["80", "80%"], ["100", "100%"]] },
    { id: "label", name: "Label", values: [["yes", "Above it"], ["no", "Hidden"]] },
    COLOUR,
  ],
  make: (v) => {
    const bar = `<div class="${cls("ui-progress", v.color)}" role="progressbar" aria-label="Daily target" aria-valuenow="${v.value}" aria-valuemin="0" aria-valuemax="100">\n    <div class="ui-progress-bar" style="width: ${v.value}%"></div>\n  </div>`;
    const label = v.label === "yes";
    return {
      html: lines('<div class="d-grid gap-1" style="max-width: 26rem">', label && `  <div class="d-flex justify-content-between ui-help"><span>Daily target</span><span>${v.value}%</span></div>`, `  ${bar}`, "</div>"),
      blade: tag("progress", words(label ? 'label="Daily target"' : 'aria-label="Daily target"', `:value="${v.value}"`, v.color !== "primary" && `color="${v.color}"`)),
    };
  },
  show: [[1000, { value: "20" }], [2000, { value: "50" }], [3000, { value: "100", color: "success" }]],
};

// ---- Avatar ----
/** A drawn face, so the page needs no photo of a person. */
const FACE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><path fill="#fcd9b6" d="M0 0h80v80H0z"/><path fill="#7c3aed" d="M12 80c0-17 12-27 28-27s28 10 28 27z"/><path fill="#5b21b6" d="M40 10c-15 0-23 11-23 25 0 13 7 25 23 25s23-12 23-25c0-14-8-25-23-25z"/><circle cx="40" cy="36" r="15" fill="#e8b48a"/><path fill="none" stroke="#5a3820" stroke-linecap="round" stroke-width="2" d="M34 35v1m12-1v1m-11 6c3 3 7 3 10 0"/></svg>')}`;
const PEOPLE = [["Aisyah Rahman", "AR", "primary", "aisyah"], ["Daniel Tan", "DT", "success", ""], ["Priya Nair", "PN", "info", ""]] as const;
const avatar: Try = {
  apart: "Give it a name, and a picture if there is one. Without a picture it shows the initials.",
  tall: 160,
  middle: true,
  start: { shows: "initials", many: "one", size: "md", color: "primary" },
  options: (v) => [
    { id: "shows", name: "Shows", values: [["initials", "Initials"], ["picture", "Picture"]] },
    { id: "many", name: "People", values: [["one", "One"], ["three", "A group"]] },
    { id: "size", name: "Size", values: [["sm", "Small"], ["md", "Normal"], ["lg", "Large"]] },
    // The colour is behind the initials, and each person in a group has their own.
    ...(v.shows === "initials" && v.many === "one" ? [COLOUR] : []),
  ],
  make: (v) => {
    const size = v.size === "md" ? "" : v.size;
    const people = v.many === "one" ? PEOPLE.slice(0, 1) : PEOPLE;
    const each = people.map(([name, initials, own, file], i) => {
      const [color, src] = [i ? own : v.shows === "picture" ? "primary" : v.many === "one" ? v.color : own, v.shows === "picture" && file ? `/photos/${file}.jpg` : ""];
      const c = `ui-avatar${size ? ` ui-avatar-${size}` : ""}${color === "primary" ? "" : ` ui-avatar-${color}`}`;
      return {
        html: src ? `<img src="${src}" alt="${name}" class="${c}">` : `<span class="${c}" role="img" aria-label="${name}">${initials}</span>`,
        blade: tag("avatar", words(`name="${name}"`, src && `src="${src}"`, size && `size="${size}"`, color !== "primary" && `color="${color}"`)),
      };
    });
    const group = (all: string[], by: number) => (all.length > 1 ? `<div class="ui-avatar-group">\n${inner(all.join("\n"), by)}\n</div>` : all[0]);
    return { html: group(each.map((e) => e.html), 2), blade: group(each.map((e) => e.blade), 4) };
  },
  draw: (html) => html.replace("/photos/aisyah.jpg", FACE),
  show: [[1300, { size: "lg" }], [2300, { shows: "picture" }], [3400, { many: "three" }]],
};

// ---- Details list ----
const ORDER = [["Customer", "Aisyah Rahman"], ["Email", "aisyah@example.com"], ["Delivery", "Pos Laju, ships tomorrow"], ["Notes", ""]] as const;
const details: Try = {
  tall: 330,
  tallOnPhone: 440,
  room: "34rem",
  screens: true,
  start: { where: "card", status: "no" },
  options: () => [
    { id: "where", name: "Where", values: [["card", "In a card"], ["page", "On the page"]] },
    { id: "status", name: "Last row", values: [["no", "Text"], ["yes", "A badge"]] },
  ],
  make: (v) => {
    const [card, badge] = [v.where === "card", v.status === "yes"];
    const rows = badge ? ORDER.slice(0, 3) : ORDER;
    const list = lines(
      '<dl class="ui-details">',
      ...rows.map(([k, x]) => `  <div class="ui-details-row"><dt>${k}</dt><dd>${x || "—"}</dd></div>`),
      badge && '  <div class="ui-details-row"><dt>Status</dt><dd><span class="ui-badge ui-badge-success">Paid</span></dd></div>',
      "</dl>",
    );
    const items = `:items="[\n${rows.map(([k, x]) => `    '${k}' => ${x ? `'${x}'` : "null"},`).join("\n")}\n]"`;
    const blade = badge
      ? `<x-ui.details ${items}>\n    <div class="ui-details-row">\n        <dt>Status</dt>\n        <dd><x-ui.badge color="success">Paid</x-ui.badge></dd>\n    </div>\n</x-ui.details>`
      : `<x-ui.details ${items} />`;
    return {
      html: card ? `<div class="ui-card" style="max-width: 32rem">\n  <h3 class="ui-card-title">Order #1042</h3>\n${inner(list, 2)}\n</div>` : list,
      blade: card ? tag("card", 'title="Order #1042" style="max-width: 32rem"', blade) : blade,
    };
  },
  show: [[1500, { status: "yes" }]],
};

// ---- List group ----
const SETTINGS = [["Profile", "profile"], ["Password", "password"], ["Notifications", "notifications"]] as const;
const COURIERS = [["truck", "Pos Laju", "RM 8.00"], ["package", "J&amp;T", "RM 6.50"]] as const;
const listGroup: Try = {
  tall: 230,
  start: { lines: "links", where: "own", now: "Profile" },
  options: (v) => [
    { id: "lines", name: "Lines", values: [["links", "Links"], ["custom", "Icons and prices"]] },
    { id: "where", name: "Where", values: [["own", "In its own box"], ["card", "In a card"]] },
    ...(v.lines === "links" ? [{ id: "now", name: "Current", values: [["Profile", "First"], ["Password", "Second"], ["", "None"]] } satisfies TryOption] : []),
  ],
  make: (v) => {
    const [links, card] = [v.lines === "links", v.where === "card"];
    const wide = links ? "20rem" : "24rem";
    const style = card ? "" : ` style="max-width: ${wide}"`;
    const rows = links
      ? SETTINGS.map(([t, to]) => `  <a href="/settings/${to}" class="ui-list-item"${v.now === t ? ' aria-current="true"' : ""}>${t}</a>`)
      : COURIERS.map(([i, t, p]) => `  <div class="ui-list-item">${svg(i)} ${t} <span class="ms-auto ui-text-muted">${p}</span></div>`);
    const html = `<div class="ui-list${card ? " ui-list-flush" : ""}"${style}>\n${rows.join("\n")}\n</div>`;
    const attrs = words(links && v.now && `active="${v.now}"`, card && "flush", !card && `style="max-width: ${wide}"`);
    const blade = links
      ? `<x-ui.list-group ${words(attrs, `:items="[`)}\n${SETTINGS.map(([t, to]) => `    '${t}' => '/settings/${to}',`).join("\n")}\n]" />`
      : tag("list-group", attrs, COURIERS.map(([i, t, p]) => `<div class="ui-list-item"><x-ui.icon name="${i}" /> ${t} <span class="ms-auto ui-text-muted">${p}</span></div>`).join("\n"));
    const title = links ? "Settings" : "Delivery";
    return card
      ? { html: `<div class="ui-card" style="max-width: ${wide}">\n  <h3 class="ui-card-title">${title}</h3>\n${inner(html, 2)}\n</div>`, blade: tag("card", `title="${title}" style="max-width: ${wide}"`, blade) }
      : { html, blade };
  },
  show: [[1300, { now: "Password" }], [2500, { lines: "custom" }]],
};

// ---- Accordion and its item ----
const accordion: Try = {
  // Room for all of them open, however they were opened.
  tall: (v) => (v.where === "card" ? 480 : 420),
  tallOnPhone: (v) => (v.where === "card" ? 560 : 500),
  room: "36rem",
  start: { open: "first", where: "page" },
  options: () => [
    { id: "open", name: "Starts with", values: [["none", "All closed"], ["first", "First open"], ["all", "All open"]] },
    { id: "where", name: "Where", values: [["page", "On the page"], ["card", "In a card"]] },
  ],
  make: (v) => {
    const card = v.where === "card";
    const isOpen = (i: number) => v.open === "all" || (v.open === "first" && i === 0);
    const html = `<div class="ui-accordion${card ? " ui-accordion-flush" : ""}">\n${FAQ.map(([q, a], i) => accItem(`faq-${i + 1}`, q, a, isOpen(i))).join("\n")}\n</div>`;
    const blade = `<x-ui.accordion${card ? " flush" : ""}>\n${FAQ.map(([q, a], i) => `    <x-ui.accordion-item title="${q}"${isOpen(i) ? " open" : ""}>${a}</x-ui.accordion-item>`).join("\n")}\n</x-ui.accordion>`;
    return card ? { html: `<div class="ui-card">\n  <h3 class="ui-card-title">Questions</h3>\n${inner(html, 2)}\n</div>`, blade: tag("card", 'title="Questions"', blade) } : { html, blade };
  },
  clicks: [[1300, '[data-bs-target="#faq-1"]'], [1900, '[data-bs-target="#faq-2"]'], [3400, '[data-bs-target="#faq-2"]'], [4000, '[data-bs-target="#faq-1"]']],
  show: [],
};
const ADDRESS = '\n        <div class="ui-field">\n          <label for="address" class="ui-label">Address</label>\n          <input type="text" id="address" name="address" value="12 Jalan Bunga" class="ui-input">\n        </div>\n      ';
const INSIDE: Record<string, [html: string, blade: string]> = {
  form: [ADDRESS, '<x-ui.input name="address" label="Address" value="12 Jalan Bunga" />'],
  text: ["12 Jalan Bunga, 50480 Kuala Lumpur", "12 Jalan Bunga, 50480 Kuala Lumpur"],
  list: [
    '\n        <dl class="ui-details">\n          <div class="ui-details-row"><dt>Address</dt><dd>12 Jalan Bunga</dd></div>\n          <div class="ui-details-row"><dt>City</dt><dd>Kuala Lumpur</dd></div>\n        </dl>\n      ',
    "<x-ui.details :items=\"['Address' => '12 Jalan Bunga', 'City' => 'Kuala Lumpur']\" />",
  ],
};
const accordionItem: Try = {
  tall: 270,
  room: "36rem",
  start: { inside: "form", open: "yes" },
  options: () => [
    { id: "inside", name: "Holds", values: [["form", "A form field"], ["text", "Text"], ["list", "A list"]] },
    { id: "open", name: "Starts", values: [["yes", "Open"], ["no", "Closed"]] },
  ],
  make: (v) => {
    const [[html, blade], open] = [INSIDE[v.inside], v.open === "yes"];
    return {
      html: `<div class="ui-accordion">\n${accItem("acc-address", "Delivery address", html, open)}\n${accItem("acc-payment", "Payment", "Card ending 4242", false)}\n</div>`,
      blade: `<x-ui.accordion>\n    <x-ui.accordion-item title="Delivery address"${open ? " open" : ""}>\n        ${blade}\n    </x-ui.accordion-item>\n    <x-ui.accordion-item title="Payment">Card ending 4242</x-ui.accordion-item>\n</x-ui.accordion>`,
    };
  },
  clicks: [[1300, '[data-bs-target="#acc-address"]'], [2400, '[data-bs-target="#acc-address"]']],
  show: [[3600, { inside: "list" }]],
};

// ---- Timeline ----
const EVENTS = [
  { t: "Delivered", time: "Today, 10:42", text: "", c: "success" },
  { t: "Out for delivery", time: "Today, 08:15", text: "With Pos Laju, tracking EP123456789MY", c: "primary" },
  { t: "Paid", time: "Yesterday, 21:03", text: "", c: "secondary" },
];
const timeline: Try = {
  tall: 240,
  tallOnPhone: 290,
  start: { far: "3", time: "yes", text: "yes" },
  options: () => [
    { id: "far", name: "Order", values: [["1", "Paid"], ["2", "On its way"], ["3", "Delivered"]] },
    { id: "time", name: "Times", half: true, values: NO_YES },
    { id: "text", name: "Details", half: true, values: NO_YES },
  ],
  make: (v) => {
    const [time, text] = [v.time === "yes", v.text === "yes"];
    const rows = EVENTS.slice(3 - Number(v.far));
    return {
      html: `<ol class="ui-timeline">\n${rows
        .map((e) => `  <li class="ui-timeline-item">\n    <span class="${cls("ui-timeline-dot", e.c)}" aria-hidden="true"></span>\n    <div class="ui-timeline-head"><span class="ui-timeline-title">${e.t}</span>${time ? `<span class="ui-timeline-time">${e.time}</span>` : ""}</div>${text && e.text ? `\n    <p class="ui-timeline-text">${e.text}</p>` : ""}\n  </li>`)
        .join("\n")}\n</ol>`,
      blade: `<x-ui.timeline :items="[\n${rows.map((e) => `    [${[`'title' => '${e.t}'`, time && `'time' => '${e.time}'`, text && e.text && `'text' => '${e.text}'`, e.c !== "primary" && `'color' => '${e.c}'`].filter(Boolean).join(", ")}],`).join("\n")}\n]" />`,
    };
  },
  show: [[1000, { far: "1" }], [2100, { far: "2" }], [3200, { far: "3" }]],
};

// ---- Empty state ----
const NOTHING: Record<string, { icon: string; title: string; text: string; action: string; does?: string }> = {
  orders: { icon: "tray", title: "No orders yet", text: "Orders show here when customers buy. Share your shop link to get the first one.", action: "Copy shop link", does: "copy" },
  products: { icon: "package", title: "No products yet", text: "Add your first product, and it shows in your shop.", action: "Add a product", does: "plus" },
  search: { icon: "magnifying-glass", title: "Nothing found", text: "No order matches “1099”. Check the number, or look at all orders.", action: "Show all orders" },
};
const empty: Try = {
  tall: 370,
  room: "40rem",
  start: { what: "orders", text: "yes", action: "yes" },
  options: () => [
    { id: "what", name: "For", values: [["orders", "Orders"], ["products", "Products"], ["search", "A search"]] },
    { id: "text", name: "Sentence", half: true, values: NO_YES },
    { id: "action", name: "Button", half: true, values: NO_YES },
  ],
  make: (v) => {
    const e = NOTHING[v.what];
    const [text, action] = [v.text === "yes", v.action === "yes"];
    return {
      html: lines(
        '<div class="ui-empty">',
        `  <div class="ui-empty-icon">${svg(e.icon)}</div>`,
        `  <h3 class="ui-empty-title">${e.title}</h3>`,
        text && `  <p class="ui-empty-text">${e.text}</p>`,
        action && `  ${btnHtml({ label: e.action, icon: e.does })}`,
        "</div>",
      ),
      blade: tag("empty", `title="${e.title}" icon="${e.icon}"`, lines(text && e.text, action && `<x-slot:action>\n    <x-ui.button${e.does ? ` icon="${e.does}"` : ""}>${e.action}</x-ui.button>\n</x-slot:action>`)),
    };
  },
  show: [[1500, { what: "products" }], [2900, { what: "search" }]],
};

// ---- Stat card ----
const DAYS = [22, 26, 24, 31, 29, 34, 33, 41, 38, 48];
const stat: Try = {
  apart: "Give it a name, a number and how it changed. A change that starts with a minus turns red.",
  tall: 240,
  room: "19rem",
  start: { change: "up", hint: "yes", trend: "no", acts: "box" },
  options: () => [
    { id: "change", name: "Change", values: [["up", "Up"], ["down", "Down"], ["none", "None"]] },
    { id: "hint", name: "Text after it", values: NO_YES },
    { id: "trend", name: "Trend line", values: NO_YES },
    { id: "acts", name: "The card is", values: [["box", "A box"], ["link", "One link"]] },
  ],
  make: (v) => {
    const down = v.change === "down";
    const change = v.change === "none" ? "" : down ? "-8%" : "+12%";
    const [hint, link] = [v.hint === "yes" ? "vs yesterday" : "", v.acts === "link"];
    const days = v.trend === "yes" ? (down ? [...DAYS].reverse() : DAYS) : null;
    const value = down ? "RM 3,952" : "RM 4,812";
    const box = link ? "a" : "div";
    return {
      html: lines(
        `<${box}${link ? ' href="/reports/sales"' : ""} class="ui-card${link ? " ui-card-link" : ""}">`,
        '  <p class="ui-stat-label">Sales today</p>',
        `  <p class="ui-stat-value">${value}</p>`,
        !!(change || hint) && `  <p class="ui-help mb-0">${words(!!change && `<span class="ui-stat-change${down ? " ui-stat-down" : ""}">${svg(down ? "trend-down" : "trend-up")}${change}</span>`, hint)}</p>`,
        !!days && `  <span class="ui-sparkline ui-sparkline-wide" data-ui-sparkline="${days.join(",")}" role="img" aria-label="${sparkLabel(days, "Last 10 days")}"></span>`,
        `</${box}>`,
      ),
      blade: tag("stat", words(`label="Sales today" value="${value}"`, !!change && `change="${change}"`, !!hint && `hint="${hint}"`, !!days && `:trend="[${days.join(", ")}]"`, link && 'href="/reports/sales"')),
    };
  },
  note: (v) => v.trend === "yes" && "ui.js draws the trend line. Add it to your page once, beside ui.css.",
  show: [[1400, { trend: "yes" }], [2900, { change: "down" }]],
};

// ---- Icon ----
const NAMES: Record<string, [name: string, says: string, label: string]> = {
  package: ["Package", "3 items in this order", "Order"],
  "check-circle": ["Tick", "Paid", "Paid"],
  truck: ["Truck", "Ships tomorrow", "On its way"],
  "warning-circle": ["Warning", "Payment failed", "Problem"],
};
const icon: Try = {
  apart: "It is as large as the text beside it and takes the text’s colour, until you choose otherwise.",
  tall: 240,
  tallOnPhone: 150,
  middle: true,
  sizes: "Icon",
  start: { name: "package", beside: "text", size: "", gap: "2", color: "" },
  options: (v) => [
    { id: "name", name: "Icon", values: Object.entries(NAMES).map(([id, [n]]) => [id, n] as const) },
    { id: "beside", name: "Beside it", values: [["text", "Text"], ["none", "Nothing"]] },
    { id: "size", name: "Size", values: [["", "The text’s"], ["24", "24px"], ["40", "40px"]] },
    ...(v.beside === "text" ? [{ id: "gap", name: "Gap", values: [["1", "4px"], ["2", "8px"], ["3", "16px"]] } as const] : []),
    { id: "color", name: "Colour", values: [["", "The text’s"], ["primary", "Primary"], ["success", "Success"], ["danger", "Danger"]] },
  ],
  make: (v) => {
    const [, says, label] = NAMES[v.name];
    const alone = v.beside === "none";
    const drawn = svg(v.name, `ui-icon${v.color ? ` ui-text-${v.color}` : ""}`)
      .replace(' aria-hidden="true"', `${v.size ? ` style="width: ${v.size}px; height: ${v.size}px"` : ""}${alone ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}`);
    const blade = tag("icon", words(`name="${v.name}"`, v.size && `size="${v.size}"`, v.color && `color="${v.color}"`, alone && `label="${esc(label)}"`));
    // A flex row keeps the words in the middle of an icon of any size, and sets the room between them.
    const row = `<p class="d-flex align-items-center gap-${v.gap} mb-0">`;
    return alone ? { html: drawn, blade } : { html: `${row}${drawn} ${says}</p>`, blade: `${row}${blade} ${says}</p>` };
  },
  show: [[1300, { name: "check-circle", color: "success" }], [2500, { name: "truck", color: "primary", size: "40" }], [3900, { gap: "3" }]],
};

// ---- Table ----
const table: Try = {
  tall: 330,
  // With fewer columns, there is room to open every row.
  tallOnPhone: (v) => (v.rows === "none" ? 250 : ({ scroll: 390, cards: 540, columns: 690 }[v.phone] ?? 330)),
  room: "none",
  screens: true,
  start: { phone: "", look: "hover", height: "normal", rows: "some" },
  options: () => [
    { id: "phone", name: "On a phone", wide: true, onPhone: true, values: [["", "Scrolls"], ["scroll", "First column stays"], ["cards", "Cards"], ["columns", "Fewer columns"]] },
    { id: "look", name: "Rows", values: [["plain", "Plain"], ["hover", "Hover"], ["striped", "Striped"]] },
    { id: "height", name: "Row height", values: [["normal", "Normal"], ["compact", "Compact"]] },
    { id: "rows", name: "Shows", wide: true, values: [["some", "Orders"], ["none", "Nothing yet"]] },
  ],
  make: (v: Values) => phoneTable({ mode: v.phone, look: v.look, compact: v.height === "compact", none: v.rows === "none" }),
  note: (v) => (v.phone === "columns" ? "ui.js adds the button that shows the folded values. Add it to your page once, beside ui.css." : v.phone && "It only changes on a phone. On a wide screen, the table stays as it is."),
  show: [[1500, { look: "striped" }], [2800, { height: "compact" }]],
};

export const DISPLAY_TRY: Record<string, Try> = { card, badge, progress, avatar, details, "list-group": listGroup, accordion, "accordion-item": accordionItem, timeline, empty, stat, icon, table };
