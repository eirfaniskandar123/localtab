import { btnHtml } from "./button";
import type { Try, TryOption, Values } from "./forms-try";
import { svg } from "./icons";
import { type NavItem, SHOP_MENU, navGroupHtml, navItemsBlade, navItemsHtml, pagesHtml, sidebarBlade, sidebarHtml } from "./navigation";

/** The playgrounds of Navigation. A click on a link in the display makes it the current one, as on your site. */
const NO_YES = [["no", "None"], ["yes", "Yes"]] as const;
const lines = (...parts: (string | false | undefined)[]) => parts.filter((p): p is string => typeof p === "string").join("\n");
const same = (names: readonly string[]) => names.map((n) => [n, n] as const);
/** The words of the link that was clicked. */
const clicked = (el: Element, link: string) => el.closest(link)?.textContent?.trim();
/** The page around it. It is one thing, so the frame can be as tall as all of it. */
const onPage = (...parts: string[]) => `<div>\n${parts.join("\n")}\n</div>`;

// ---- Top bar ----
const LINKS = ["Orders", "Customers", "Reports"] as const;
const FROM: Record<string, string> = { sm: "576 px", md: "768 px", lg: "992 px" };
const navbar: Try = {
  page: "<div data-spot></div>",
  room: "none",
  tall: 260,
  screens: true,
  real: true,
  start: { now: "Orders", expand: "md", button: "yes" },
  options: () => [
    { id: "now", name: "Current page", values: same(LINKS) },
    { id: "expand", name: "In a row from", values: Object.entries(FROM) },
    { id: "button", name: "Button", values: NO_YES },
  ],
  make: (v) => {
    const [to, button] = [v.expand, v.button === "yes"];
    const menu = btnHtml({ label: "Open the menu", icon: "list", iconOnly: true, variant: "ghost", tip: "bottom", attrs: 'data-bs-toggle="collapse" data-bs-target="#main-nav" aria-controls="main-nav" aria-expanded="false"' }).replace('class="ui-btn', `class="d-${to}-none ui-btn`);
    return {
      html: lines(
        `<nav class="navbar navbar-expand-${to} ui-navbar">\n  <div class="container">\n    <a class="navbar-brand" href="/">Order desk</a>\n    ${menu}\n    <div class="collapse navbar-collapse" id="main-nav">\n      <div class="navbar-nav me-auto gap-1 py-2 py-${to}-0">`,
        ...LINKS.map((l) => `        <a href="/${l.toLowerCase()}" class="ui-nav-link"${l === v.now ? ' aria-current="page"' : ""}>${l}</a>`),
        "      </div>",
        button && `      <div class="d-flex align-items-center gap-2 pb-2 pb-${to}-0">\n        ${btnHtml({ label: "New order", size: "sm", icon: "plus" })}\n      </div>`,
        "    </div>\n  </div>\n</nav>",
      ),
      blade: lines(
        `<x-ui.navbar brand="Order desk"${to === "md" ? "" : ` expand="${to}"`}>`,
        ...LINKS.map((l) => `    <x-ui.nav-link href="/${l.toLowerCase()}"${l === v.now ? " active" : ""}>${l}</x-ui.nav-link>`),
        button && '    <x-slot:actions>\n        <x-ui.button size="sm" icon="plus">New order</x-ui.button>\n    </x-slot:actions>',
        "</x-ui.navbar>",
      ),
    };
  },
  draw: (html, v) => onPage(html, `<div class="container py-4"><h2 class="h4 mb-1">${v.now}</h2><p class="ui-help">The page goes here.</p></div>`),
  tap: (el) => {
    const now = clicked(el, ".ui-nav-link");
    return now ? { now } : undefined;
  },
  note: (v) => `On a screen narrower than ${FROM[v.expand]}, the links are behind a menu button. Try it on a phone.`,
  show: [[1200, { now: "Customers" }]],
  phone: [2300, 5200],
  clicks: [[3100, '[data-bs-toggle="collapse"]'], [4500, '[data-bs-toggle="collapse"]']],
};

// ---- Nav link ----
const PLACES: Record<string, string> = { package: "Orders", users: "Customers", gear: "Settings" };
const navLink: Try = {
  apart: "It goes in the top bar or the sidebar. It marks itself when its address is the one of the page.",
  middle: true,
  sizes: "Icon",
  tall: 230,
  start: { icon: "package", now: "yes" },
  options: () => [
    { id: "icon", name: "Icon", values: [["package", "Orders"], ["users", "Customers"], ["gear", "Settings"], ["", "None"]] },
    { id: "now", name: "Current page", values: [["no", "Another one"], ["yes", "This one"]] },
  ],
  make: (v) => {
    const [text, now] = [PLACES[v.icon] ?? "Orders", v.now === "yes"];
    const to = `/${text.toLowerCase()}`;
    return {
      html: `<a href="${to}" class="ui-nav-link"${now ? ' aria-current="page"' : ""}>${v.icon && svg(v.icon)}${text}</a>`,
      blade: `<x-ui.nav-link href="${to}"${v.icon && ` icon="${v.icon}"`}${now ? " active" : ""}>${text}</x-ui.nav-link>`,
    };
  },
  tap: (el) => (el.closest(".ui-nav-link") ? { now: "yes" } : undefined),
  note: (v) => v.now === "yes" && "You can leave out active: on /orders, the link to /orders marks itself. In plain HTML, you add aria-current to the page's own link.",
  show: [[1300, { now: "no" }], [2300, { icon: "users" }], [3300, { now: "yes" }]],
};

// ---- Nav group ----
const GROUPS: Record<string, (typeof SHOP_MENU)[number]> = { package: SHOP_MENU[1], "shopping-cart": SHOP_MENU[2] };
const navGroup: Try = {
  room: "18rem",
  tall: 230,
  start: { item: "package", open: "yes", now: "yes", icon: "yes" },
  options: () => [
    { id: "item", name: "Main item", values: Object.entries(GROUPS).map(([id, g]) => [id, g.text] as const) },
    { id: "open", name: "Dropdown", values: [["no", "Closed"], ["yes", "Open"]] },
    { id: "now", name: "Current page", values: [["no", "Another one"], ["yes", "In it"]] },
    { id: "icon", name: "Icon", values: NO_YES },
  ],
  make: (v) => {
    const g = GROUPS[v.item];
    const [open, now, icons] = [v.open === "yes", v.now === "yes" ? g.links![0].text : "", v.icon === "yes"];
    const inside = g.links!.map((l) => `<a href="${l.href}" class="ui-nav-link"${l.text === now ? ' aria-current="page"' : ""}>${l.text}</a>`);
    // It opens by itself for the current page. Only the other way round has to be said.
    const say = open === !!now ? "" : open ? " open" : ' :open="false"';
    return { html: navGroupHtml({ title: g.text, icon: icons ? g.icon : "", open, inside }), blade: navItemsBlade([g], now, { icons }).replace(/>/, `${say}>`) };
  },
  draw: (html) => `<nav class="ui-sidebar" aria-label="Sidebar">\n${html}\n</nav>`,
  toggled: (open) => ({ open: open ? "yes" : "no" }),
  tap: (el) => (el.closest("a.ui-nav-link") ? { now: "yes" } : undefined),
  note: (v) => (v.now === "yes" ? (v.open === "no" ? "Closed, it keeps the colour of the current page, so people still see where they are." : "In Blade it opens by itself, because the current page is in it.") : ""),
  show: [[1300, { open: "no" }], [2600, { open: "yes" }], [3700, { item: "shopping-cart" }]],
};

// ---- Sidebar ----
const FLAT: NavItem[] = SHOP_MENU.map((i) => ({ ...i, links: undefined }));
const menuOf = (v: Values) => (v.drop === "yes" ? SHOP_MENU : FLAT);
const pagesOf = (v: Values) => menuOf(v).flatMap((i) => (i.links ?? [i]).map((l) => l.text));
const sidebar: Try = {
  room: "none",
  screens: true,
  real: true,
  tall: 270,
  start: { now: "All orders", drop: "yes", one: "no", title: "yes", icons: "yes" },
  options: (v) => [
    { id: "now", name: "Current page", wide: v.drop === "yes", values: same(pagesOf(v)) },
    { id: "drop", name: "Dropdowns", half: true, values: NO_YES },
    ...(v.drop === "yes" ? [{ id: "one", name: "Open", half: true, values: [["no", "Any"], ["yes", "One"]] } satisfies TryOption] : []),
    { id: "title", name: "Title", half: true, values: NO_YES },
    { id: "icons", name: "Icons", half: true, values: NO_YES },
  ],
  // Without dropdowns, a page in one is the main item itself. And back again.
  fix: (next) => {
    if (pagesOf(next).includes(next.now)) return next;
    const main = SHOP_MENU.find((i) => i.text === next.now || i.links?.some((l) => l.text === next.now))!;
    return { ...next, now: next.drop === "yes" ? main.links![0].text : main.text };
  },
  make: (v) => {
    const [title, how] = [v.title === "yes" ? "Shop" : "", { icons: v.icons === "yes", name: v.one === "yes" ? "menu" : "" }];
    return { html: sidebarHtml(navItemsHtml(menuOf(v), v.now, how), title), blade: sidebarBlade(navItemsBlade(menuOf(v), v.now, how), title) };
  },
  draw: (html, v) => html.replace("Page content", `This is the page ${v.now}.`),
  tap: (el) => {
    const now = clicked(el, "a.ui-nav-link");
    return now ? { now } : undefined;
  },
  note: (v) => v.drop === "yes" && (v.one === "yes" ? "Open Products, and Orders closes." : "Click Products to open it. The dropdown with the current page in it is open by itself."),
  show: [[1300, { now: "Stock" }], [2700, { now: "Dashboard" }], [3900, { drop: "no" }]],
};

// ---- Breadcrumb ----
const TRAIL = [["Orders", "/orders"], ["#1042", "/orders/1042"], ["Edit", "/orders/1042/edit"]] as const;
const TITLES: Record<string, string> = { Home: "Home", Orders: "Orders", "#1042": "Order #1042", Edit: "Edit order #1042" };
const SIGNS = ["/", ">", "→", "•"] as const;
const breadcrumb: Try = {
  tall: 210,
  start: { sign: "/", page: "Edit", home: "no" },
  options: () => [
    { id: "sign", name: "Between them", values: same(SIGNS) },
    { id: "page", name: "Current page", values: same(TRAIL.map(([l]) => l)) },
    { id: "home", name: "Starts with", values: [["no", "Orders"], ["yes", "Home"]] },
  ],
  make: (v) => {
    const far = TRAIL.findIndex(([l]) => l === v.page) + 1;
    const all: (readonly [string, string])[] = [...(v.home === "yes" ? [["Home", "/"] as const] : []), ...TRAIL.slice(0, far)];
    const last = all.length - 1;
    const own = v.sign !== "/";
    return {
      html: `<nav aria-label="Breadcrumb">\n  <ol class="ui-breadcrumb"${own ? ` style="--ui-crumb: '${v.sign}'"` : ""}>\n${all.map(([l, to], i) => `    <li>${i === last ? `<span aria-current="page">${l}</span>` : `<a href="${to}">${l}</a>`}</li>`).join("\n")}\n  </ol>\n</nav>`,
      blade: `<x-ui.breadcrumb${own ? ` separator="${v.sign}"` : ""} :items="[${all.map(([l, to], i) => `'${l}' => ${i === last ? "null" : `'${to}'`}`).join(", ")}]" />`,
    };
  },
  draw: (html, v) => onPage(html, `<h2 class="h4 mt-2 mb-0">${TITLES[v.page]}</h2>`),
  // Home is a page of its own, without a breadcrumb.
  tap: (el) => {
    const page = clicked(el, ".ui-breadcrumb a");
    return page && page !== "Home" ? { page } : undefined;
  },
  note: (v) => v.sign !== "/" && `For the same sign on every page, add :root { --ui-crumb: '${v.sign}' } to your own CSS.`,
  show: [[1100, { sign: ">" }], [2000, { sign: "→" }], [3000, { page: "#1042" }], [4000, { home: "yes" }]],
};

// ---- Tabs ----
const TABS: Record<string, readonly string[]> = { underline: ["Details", "Items", "History"], pills: ["All", "Paid", "Pending"] };
const MORE = ["Details", "Items", "History", "Payments", "Delivery", "Notes"] as const;
const slug = (l: string) => (l === "Details" ? "/orders/1042" : `/orders/1042/${l.toLowerCase()}`);
const tabsOf = (v: Values) => (v.look === "pills" ? TABS.pills : v.many === "six" ? MORE : TABS.underline);
const SAYS: Record<string, string> = { Details: "Aisyah Rahman · RM 248.00", Items: "3 items: 2 batik shirts and a mug", History: "Paid yesterday, sent today", Payments: "Card, paid in full", Delivery: "Pos Laju, arrives tomorrow", Notes: "Ring the bell twice", All: "95 orders", Paid: "81 paid orders", Pending: "14 orders wait for payment" };
const tabs: Try = {
  tall: 230,
  room: "34rem",
  screens: true,
  start: { look: "underline", many: "three", open: "Items" },
  options: (v) => [
    { id: "look", name: "Look", values: [["underline", "Underline"], ["pills", "Pills"]] },
    ...(v.look === "underline" ? [{ id: "many", name: "Tabs", values: [["three", "Three"], ["six", "Six"]] } satisfies TryOption] : []),
    { id: "open", name: "Open", wide: v.many === "six", values: same(tabsOf(v)) },
  ],
  // Another set of tabs opens on its second one.
  fix: (next, patch) => {
    const v: Values = patch.look === "pills" ? { ...next, many: "three" } : next;
    return tabsOf(v).includes(v.open) ? v : { ...v, open: tabsOf(v)[1] };
  },
  make: (v) => {
    const pills = v.look === "pills";
    const to = (l: string) => (pills ? `?status=${l.toLowerCase()}` : slug(l));
    const all = tabsOf(v);
    return {
      html: `<nav class="ui-tabs${pills ? " ui-tabs-pills" : ""}" aria-label="Sections">\n${all.map((l) => `  <a href="${to(l)}" class="ui-tab"${l === v.open ? ' aria-current="page"' : ""}>${l}</a>`).join("\n")}\n</nav>`,
      blade: `<x-ui.tabs${pills ? ' variant="pills"' : ""} active="${v.open}" :items="[${all.map((l) => `'${l}' => '${to(l)}'`).join(", ")}]" />`,
    };
  },
  draw: (html, v) => onPage(html, `<p class="mt-3 mb-0">${SAYS[v.open]}</p>`),
  tap: (el) => {
    const open = clicked(el, ".ui-tab");
    return open ? { open } : undefined;
  },
  note: (v) => (v.many === "six" ? "Where they don't all fit, like on a phone, the row scrolls sideways." : "Each tab is a page of its own, so it needs no JavaScript and the back button works."),
  show: [[1200, { open: "History" }], [2200, { open: "Details" }], [3300, { look: "pills" }]],
};

// ---- Pagination ----
const LENGTH: Record<string, number> = { few: 28, many: 95, lots: 384 };
const lastOf = (v: Values) => Math.ceil(LENGTH[v.rows] / 10);
const pagination: Try = {
  room: "46rem",
  screens: true,
  tall: 170,
  start: { rows: "many", kind: "numbers", info: "yes", page: "2" },
  options: (v) => [
    { id: "kind", name: "Shows", values: [["numbers", "Page numbers"], ["simple", "Only the arrows"]] },
    { id: "rows", name: "Orders", values: Object.entries(LENGTH).map(([id, n]) => [id, String(n)] as const) },
    ...(v.kind === "numbers" ? [{ id: "info", name: "Count", wide: v.rows !== "few", values: NO_YES } satisfies TryOption] : []),
    { id: "page", name: "Page", wide: v.rows !== "few", values: Array.from({ length: Math.min(10, lastOf(v)) }, (_, i) => [String(i + 1), String(i + 1)] as const).concat(Number(v.page) > 10 ? [[v.page, v.page]] : []) },
  ],
  fix: (next) => ({ ...next, page: String(Math.min(Number(next.page), lastOf(next))), info: next.kind === "simple" ? "yes" : next.info }),
  make: (v) => {
    const info = v.info === "yes";
    return { html: pagesHtml(Number(v.page), lastOf(v), LENGTH[v.rows], { info, numbers: v.kind === "numbers" }), blade: `<x-ui.pagination :paginator="$orders"${info ? "" : ' :info="false"'} />` };
  },
  tap: (el, v) => {
    const link = el.closest("a.ui-page");
    if (!link) return;
    const way = { "Previous page": -1, "Next page": 1 }[link.getAttribute("aria-label") ?? ""];
    return { page: way ? String(Number(v.page) + way) : link.textContent!.trim() };
  },
  note: (v) => (v.kind === "simple" ? "For this, write simplePaginate(10) in your route in place of paginate(10). It is faster on a very long list, because nothing is counted." : `On a phone, the numbers become one line: Page ${v.page} of ${lastOf(v)}. In Blade, Laravel fills in the page and the count, so your line stays the same.`),
  show: [[1200, { page: "3" }], [1900, { page: "4" }], [3000, { rows: "lots", page: "20" }]],
};

// ---- Steps ----
const STEPS: Record<string, readonly string[]> = { three: ["Customer", "Items", "Payment"], five: ["Customer", "Items", "Delivery", "Payment", "Check"] };
const steps: Try = {
  tall: 280,
  room: "40rem",
  screens: true,
  start: { many: "three", on: "2" },
  options: (v) => [
    { id: "many", name: "Steps", wide: v.many === "five", values: [["three", "Three"], ["five", "Five"]] },
    { id: "on", name: "On step", wide: v.many === "five", values: [...STEPS[v.many].map((_, i) => [String(i + 1), String(i + 1)] as const), [String(STEPS[v.many].length + 1), "All done"]] },
  ],
  fix: (next) => ({ ...next, on: String(Math.min(Number(next.on), STEPS[next.many].length + 1)) }),
  make: (v) => {
    const [all, on] = [STEPS[v.many], Number(v.on)];
    return {
      html: `<ol class="ui-steps">\n${all
        .map((l, i) => {
          const done = i + 1 < on;
          const step = `  <li class="ui-step${done ? " is-done" : ""}"${i + 1 === on ? ' aria-current="step"' : ""}><span class="ui-step-num">${done ? svg("check") : i + 1}</span><span>${l}${done ? ' <span class="visually-hidden">(done)</span>' : ""}</span></li>`;
          return i === all.length - 1 ? step : `${step}\n  <li class="ui-step-line${done ? " is-done" : ""}" role="presentation"></li>`;
        })
        .join("\n")}\n</ol>`,
      blade: `<x-ui.steps :steps="[${all.map((l) => `'${l}'`).join(", ")}]" :current="${on}" />`,
    };
  },
  // The form it belongs to: Back and Next go through the steps.
  draw: (html, v) => {
    const [all, on] = [STEPS[v.many], Number(v.on)];
    const done = on > all.length;
    return onPage(
      html,
      `<div class="ui-card mt-4"><h2 class="ui-card-title">${done ? "Order placed" : all[on - 1]}</h2><p class="ui-card-text">${done ? "Every step has a tick." : `This is step ${on} of ${all.length}.`}</p><div class="ui-card-footer">${btnHtml({ label: done ? "Start again" : on === all.length ? "Place order" : "Next", size: "sm" })}${on > 1 && !done ? btnHtml({ label: "Back", size: "sm", variant: "ghost" }) : ""}</div></div>`,
    );
  },
  tap: (el, v) => {
    const button = clicked(el, ".ui-btn");
    if (!button) return;
    return { on: button === "Start again" ? "1" : String(Number(v.on) + (button === "Back" ? -1 : 1)) };
  },
  show: [[1200, { on: "3" }], [2300, { on: "4" }], [3500, { on: "1" }]],
};

export const NAVIGATION_TRY: Record<string, Try> = { navbar, "nav-link": navLink, "nav-group": navGroup, sidebar, breadcrumb, tabs, pagination, steps };
